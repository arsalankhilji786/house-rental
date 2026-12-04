-- Business rules enforced by PostgreSQL itself, so they hold even if the
-- application has a bug or someone writes to the database by hand.
-- Every custom error starts with "RULE:" so the API can show it safely.

-- ═════════════════════════ CHECK constraints ═════════════════════════

ALTER TABLE users
  ADD CONSTRAINT users_email_lowercase   CHECK (email = lower(email)),
  ADD CONSTRAINT users_phone_e164        CHECK (phone ~ '^\+[1-9][0-9]{7,14}$'),
  ADD CONSTRAINT users_full_name_present CHECK (length(btrim(full_name)) >= 2),
  ADD CONSTRAINT users_agency_name_only_for_agents
    CHECK (agency_name IS NULL OR role = 'agent'),
  -- Only home owners and agents go through verification.
  ADD CONSTRAINT users_verification_only_for_listers
    CHECK (role IN ('home_owner', 'agent') OR verification_status = 'unverified');

ALTER TABLE verification_documents
  -- Keeps owner paperwork and agent paperwork strictly apart.
  ADD CONSTRAINT documents_type_matches_role CHECK (
    (role_at_submission = 'home_owner' AND document_type IN
      ('property_deed', 'fard', 'allotment_letter', 'utility_bill', 'cnic'))
    OR
    (role_at_submission = 'agent' AND document_type IN
      ('agency_registration', 'ntn_certificate', 'visiting_card', 'cnic'))
  ),
  ADD CONSTRAINT documents_review_fields CHECK (
    (status = 'pending'
       AND reviewed_by IS NULL AND reviewed_at IS NULL AND rejection_reason IS NULL)
    OR
    (status = 'approved'
       AND reviewed_by IS NOT NULL AND reviewed_at IS NOT NULL AND rejection_reason IS NULL)
    OR
    (status IN ('rejected', 'reupload_requested')
       AND reviewed_by IS NOT NULL AND reviewed_at IS NOT NULL
       AND length(btrim(coalesce(rejection_reason, ''))) >= 5)
  ),
  ADD CONSTRAINT documents_size_limit CHECK (size_bytes BETWEEN 1 AND 5242880),
  ADD CONSTRAINT documents_mime_allowed
    CHECK (mime_type IN ('application/pdf', 'image/jpeg', 'image/png', 'image/webp'));

ALTER TABLE properties
  ADD CONSTRAINT properties_rent_positive    CHECK (monthly_rent BETWEEN 1000 AND 100000000),
  ADD CONSTRAINT properties_deposit_valid    CHECK (security_deposit BETWEEN 0 AND 1000000000),
  ADD CONSTRAINT properties_advance_valid    CHECK (advance_amount BETWEEN 0 AND 1000000000),
  ADD CONSTRAINT properties_bedrooms_valid   CHECK (bedrooms BETWEEN 0 AND 30),
  ADD CONSTRAINT properties_bathrooms_valid  CHECK (bathrooms BETWEEN 0 AND 30),
  ADD CONSTRAINT properties_size_valid       CHECK (area_sq_ft BETWEEN 50 AND 1000000),
  ADD CONSTRAINT properties_images_limit     CHECK (cardinality(images) <= 12),
  ADD CONSTRAINT properties_coordinates_pair CHECK (
    (latitude IS NULL AND longitude IS NULL)
    OR (latitude BETWEEN -90 AND 90 AND longitude BETWEEN -180 AND 180)
  );

ALTER TABLE inquiries
  ADD CONSTRAINT inquiries_not_to_self     CHECK (sender_id <> receiver_id),
  ADD CONSTRAINT inquiries_message_present CHECK (length(btrim(message)) >= 5);

ALTER TABLE inquiry_replies
  ADD CONSTRAINT replies_message_present CHECK (length(btrim(message)) >= 1);

-- ═══════════════════════════ Partial indexes ═════════════════════════
-- Public search only ever reads live listings, so these stay small and fast.

CREATE INDEX properties_live_newest_idx
  ON properties (created_at DESC, id) WHERE availability_status = 'available';

CREATE INDEX properties_live_owner_newest_idx
  ON properties (created_at DESC, id)
  WHERE availability_status = 'available' AND lister_type = 'home_owner';

-- A user can have only one document of each type waiting for review.
CREATE UNIQUE INDEX documents_one_pending_per_type_idx
  ON verification_documents (user_id, document_type) WHERE status = 'pending';

-- ═══════════════════════════ User guards ═════════════════════════════

CREATE FUNCTION has_required_documents(p_user uuid) RETURNS boolean
LANGUAGE sql STABLE AS $$
  SELECT CASE u.role
    WHEN 'home_owner' THEN
      EXISTS (SELECT 1 FROM verification_documents d
               WHERE d.user_id = u.id AND d.status = 'approved' AND d.document_type = 'cnic')
      AND EXISTS (SELECT 1 FROM verification_documents d
               WHERE d.user_id = u.id AND d.status = 'approved' AND d.document_type IN
                 ('property_deed', 'fard', 'allotment_letter', 'utility_bill'))
    WHEN 'agent' THEN
      EXISTS (SELECT 1 FROM verification_documents d
               WHERE d.user_id = u.id AND d.status = 'approved' AND d.document_type = 'cnic')
      AND EXISTS (SELECT 1 FROM verification_documents d
               WHERE d.user_id = u.id AND d.status = 'approved' AND d.document_type IN
                 ('agency_registration', 'ntn_certificate'))
    ELSE false
  END
  FROM users u WHERE u.id = p_user
$$;

CREATE FUNCTION guard_user() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    IF NEW.verification_status <> 'unverified' THEN
      RAISE EXCEPTION 'RULE: New accounts always start as unverified';
    END IF;
    RETURN NEW;
  END IF;

  IF NEW.role <> OLD.role THEN
    RAISE EXCEPTION 'RULE: An account role cannot be changed';
  END IF;

  -- The name an admin checked against the documents must not change afterwards.
  IF OLD.verification_status = 'verified'
     AND (NEW.full_name IS DISTINCT FROM OLD.full_name
          OR NEW.agency_name IS DISTINCT FROM OLD.agency_name) THEN
    RAISE EXCEPTION 'RULE: Name and agency name are locked after verification';
  END IF;

  IF NEW.verification_status = 'verified'
     AND OLD.verification_status <> 'verified'
     AND NOT has_required_documents(NEW.id) THEN
    RAISE EXCEPTION 'RULE: Required documents have not all been approved';
  END IF;

  RETURN NEW;
END $$;

CREATE TRIGGER users_guard BEFORE INSERT OR UPDATE ON users
  FOR EACH ROW EXECUTE FUNCTION guard_user();

-- When a lister is verified, un-verified or suspended, update their listings.
CREATE FUNCTION sync_lister_properties() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  UPDATE properties
     SET is_verified_lister = (NEW.verification_status = 'verified'),
         availability_status = CASE
           WHEN availability_status = 'available'
                AND (NEW.verification_status <> 'verified' OR NEW.account_status <> 'active')
           THEN 'hidden'::availability_status
           ELSE availability_status
         END,
         updated_at = now()
   WHERE lister_id = NEW.id;
  RETURN NULL;
END $$;

CREATE TRIGGER users_sync_properties
  AFTER UPDATE OF verification_status, account_status ON users
  FOR EACH ROW
  WHEN (OLD.verification_status IS DISTINCT FROM NEW.verification_status
        OR OLD.account_status IS DISTINCT FROM NEW.account_status)
  EXECUTE FUNCTION sync_lister_properties();

-- ═══════════════════════ Verification documents ══════════════════════

CREATE FUNCTION guard_document() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE
  submitter_role_now user_role;
BEGIN
  IF TG_OP = 'INSERT' THEN
    SELECT role INTO submitter_role_now FROM users WHERE id = NEW.user_id;
    IF submitter_role_now::text IS DISTINCT FROM NEW.role_at_submission::text THEN
      RAISE EXCEPTION 'RULE: Document role must match the account role';
    END IF;
    IF NEW.status <> 'pending' THEN
      RAISE EXCEPTION 'RULE: New documents must start as pending';
    END IF;
    RETURN NEW;
  END IF;

  -- The evidence itself is immutable. Upload a new document instead.
  IF (NEW.user_id, NEW.role_at_submission, NEW.document_type, NEW.file_url, NEW.sha256)
     IS DISTINCT FROM
     (OLD.user_id, OLD.role_at_submission, OLD.document_type, OLD.file_url, OLD.sha256) THEN
    RAISE EXCEPTION 'RULE: A submitted document cannot be altered';
  END IF;

  IF NEW.reviewed_by IS NOT NULL
     AND NEW.reviewed_by IS DISTINCT FROM OLD.reviewed_by
     AND NOT EXISTS (SELECT 1 FROM users
                      WHERE id = NEW.reviewed_by AND role = 'admin' AND account_status = 'active') THEN
    RAISE EXCEPTION 'RULE: Only an active admin can review documents';
  END IF;

  RETURN NEW;
END $$;

CREATE TRIGGER documents_guard BEFORE INSERT OR UPDATE ON verification_documents
  FOR EACH ROW EXECUTE FUNCTION guard_document();

-- Single source of truth for users.verification_status:
--   verified   : every required group has an approved document
--   rejected   : a required group was turned down and nothing replaces it
--   pending    : every required group is approved or waiting for review
--   unverified : something required has not been uploaded yet
CREATE FUNCTION refresh_user_verification(p_user uuid) RETURNS void
LANGUAGE plpgsql AS $$
DECLARE
  v_role   user_role;
  v_status verification_status;
BEGIN
  -- Lock the user row so two reviews cannot race each other.
  SELECT role INTO v_role FROM users WHERE id = p_user FOR UPDATE;
  IF v_role IS NULL OR v_role NOT IN ('home_owner', 'agent') THEN
    RETURN;
  END IF;

  IF has_required_documents(p_user) THEN
    v_status := 'verified';
  ELSE
    WITH required(grp, doc_type) AS (
      SELECT 'identity', 'cnic'::document_type
      UNION ALL
      SELECT 'proof', t FROM unnest(
        CASE v_role
          WHEN 'home_owner' THEN
            ARRAY['property_deed', 'fard', 'allotment_letter', 'utility_bill']::document_type[]
          ELSE
            ARRAY['agency_registration', 'ntn_certificate']::document_type[]
        END) AS t
    ),
    grouped AS (
      SELECT r.grp,
             coalesce(bool_or(d.status IN ('pending', 'approved')), false)            AS covered,
             coalesce(bool_or(d.status IN ('rejected', 'reupload_requested')), false) AS refused
        FROM required r
        LEFT JOIN verification_documents d
               ON d.user_id = p_user AND d.document_type = r.doc_type
       GROUP BY r.grp
    )
    SELECT CASE
             WHEN bool_or(refused AND NOT covered) THEN 'rejected'::verification_status
             WHEN bool_and(covered)                THEN 'pending'::verification_status
             ELSE 'unverified'::verification_status
           END
      INTO v_status
      FROM grouped;
  END IF;

  UPDATE users
     SET verification_status = v_status, updated_at = now()
   WHERE id = p_user AND verification_status <> v_status;
END $$;

CREATE FUNCTION after_document_change() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  PERFORM refresh_user_verification(
    CASE WHEN TG_OP = 'DELETE' THEN OLD.user_id ELSE NEW.user_id END);
  RETURN NULL;
END $$;

CREATE TRIGGER documents_refresh_status
  AFTER INSERT OR UPDATE OR DELETE ON verification_documents
  FOR EACH ROW EXECUTE FUNCTION after_document_change();

-- ════════════════════════════ Properties ═════════════════════════════

CREATE FUNCTION guard_property() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE
  lister users%ROWTYPE;
BEGIN
  IF TG_OP = 'UPDATE' AND NEW.lister_id <> OLD.lister_id THEN
    RAISE EXCEPTION 'RULE: A listing cannot be moved to another account';
  END IF;

  -- Share lock: verification cannot be revoked halfway through a publish.
  SELECT * INTO lister FROM users WHERE id = NEW.lister_id FOR SHARE;

  IF lister.role IS NULL OR lister.role NOT IN ('home_owner', 'agent') THEN
    RAISE EXCEPTION 'RULE: Only home owners and agents can create listings';
  END IF;

  -- Whatever the client sent, these two come from the user record.
  NEW.lister_type        := lister.role::text::lister_type;
  NEW.is_verified_lister := (lister.verification_status = 'verified');

  IF NEW.availability_status = 'available' THEN
    IF lister.verification_status <> 'verified' THEN
      RAISE EXCEPTION 'RULE: Your documents must be approved before a listing can go live';
    END IF;
    IF lister.account_status <> 'active' THEN
      RAISE EXCEPTION 'RULE: This account is suspended';
    END IF;
    IF NEW.blocked_reason IS NOT NULL THEN
      RAISE EXCEPTION 'RULE: This listing was taken down by an admin';
    END IF;
  END IF;

  RETURN NEW;
END $$;

CREATE TRIGGER properties_guard BEFORE INSERT OR UPDATE ON properties
  FOR EACH ROW EXECUTE FUNCTION guard_property();

-- ════════════════════════════ Messaging ══════════════════════════════

CREATE FUNCTION guard_inquiry() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM users
                  WHERE id = NEW.sender_id AND role = 'tenant' AND account_status = 'active') THEN
    RAISE EXCEPTION 'RULE: Only active tenant accounts can send inquiries';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM properties
                  WHERE id = NEW.property_id AND lister_id = NEW.receiver_id
                    AND availability_status = 'available') THEN
    RAISE EXCEPTION 'RULE: Inquiries must go to the lister of an available property';
  END IF;
  RETURN NEW;
END $$;

CREATE TRIGGER inquiries_guard BEFORE INSERT ON inquiries
  FOR EACH ROW EXECUTE FUNCTION guard_inquiry();

CREATE FUNCTION guard_reply() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM inquiries
                  WHERE id = NEW.inquiry_id
                    AND NEW.author_id IN (sender_id, receiver_id)) THEN
    RAISE EXCEPTION 'RULE: Only the two people in a conversation can reply';
  END IF;
  RETURN NEW;
END $$;

CREATE TRIGGER replies_guard BEFORE INSERT ON inquiry_replies
  FOR EACH ROW EXECUTE FUNCTION guard_reply();
