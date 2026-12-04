ALTER TABLE properties
  ADD COLUMN location_verified boolean NOT NULL DEFAULT false,
  ADD COLUMN location_verified_at timestamptz(3),
  ADD COLUMN location_verified_by uuid,
  ADD CONSTRAINT properties_location_verified_by_fkey
    FOREIGN KEY (location_verified_by) REFERENCES users(id) ON DELETE RESTRICT,
  ADD CONSTRAINT properties_location_review_fields CHECK (
    (location_verified AND location_verified_at IS NOT NULL AND location_verified_by IS NOT NULL)
    OR
    (NOT location_verified AND location_verified_at IS NULL AND location_verified_by IS NULL)
  );

ALTER TABLE verification_documents
  ADD COLUMN property_id uuid,
  ADD COLUMN location_fingerprint char(64),
  ADD CONSTRAINT verification_documents_property_id_fkey
    FOREIGN KEY (property_id) REFERENCES properties(id) ON DELETE CASCADE,
  ADD CONSTRAINT documents_location_fingerprint_pair CHECK (
    (property_id IS NULL AND location_fingerprint IS NULL)
    OR
    (property_id IS NOT NULL AND location_fingerprint IS NOT NULL AND length(location_fingerprint) = 64)
  );

ALTER TABLE verification_documents
  DROP CONSTRAINT documents_type_matches_role,
  ADD CONSTRAINT documents_type_matches_role CHECK (
    (
      property_id IS NOT NULL
      AND document_type IN ('property_deed', 'fard', 'allotment_letter', 'utility_bill')
    )
    OR
    (
      property_id IS NULL
      AND (
        (role_at_submission = 'home_owner' AND document_type IN
          ('property_deed', 'fard', 'allotment_letter', 'utility_bill', 'cnic'))
        OR
        (role_at_submission = 'agent' AND document_type IN
          ('agency_registration', 'ntn_certificate', 'visiting_card', 'cnic'))
      )
    )
  );

DROP INDEX documents_one_pending_per_type_idx;
CREATE UNIQUE INDEX documents_one_pending_account_type_idx
  ON verification_documents (user_id, document_type)
  WHERE property_id IS NULL AND status = 'pending';
CREATE UNIQUE INDEX documents_one_pending_property_type_idx
  ON verification_documents (property_id, document_type)
  WHERE property_id IS NOT NULL AND status = 'pending';

CREATE INDEX verification_documents_property_id_status_created_at_idx
  ON verification_documents (property_id, status, created_at);

CREATE OR REPLACE FUNCTION has_required_documents(p_user uuid) RETURNS boolean
LANGUAGE sql STABLE AS $$
  SELECT CASE u.role
    WHEN 'home_owner' THEN
      EXISTS (SELECT 1 FROM verification_documents d
               WHERE d.user_id = u.id AND d.property_id IS NULL
                 AND d.status = 'approved' AND d.document_type = 'cnic')
      AND EXISTS (SELECT 1 FROM verification_documents d
               WHERE d.user_id = u.id AND d.property_id IS NULL
                 AND d.status = 'approved' AND d.document_type IN
                   ('property_deed', 'fard', 'allotment_letter', 'utility_bill'))
    WHEN 'agent' THEN
      EXISTS (SELECT 1 FROM verification_documents d
               WHERE d.user_id = u.id AND d.property_id IS NULL
                 AND d.status = 'approved' AND d.document_type = 'cnic')
      AND EXISTS (SELECT 1 FROM verification_documents d
               WHERE d.user_id = u.id AND d.property_id IS NULL
                 AND d.status = 'approved' AND d.document_type IN
                   ('agency_registration', 'ntn_certificate'))
    ELSE false
  END
  FROM users u WHERE u.id = p_user
$$;

CREATE OR REPLACE FUNCTION refresh_user_verification(p_user uuid) RETURNS void
LANGUAGE plpgsql AS $$
DECLARE
  v_role   user_role;
  v_status verification_status;
BEGIN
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
             coalesce(bool_or(d.status IN ('pending', 'approved')), false) AS covered,
             coalesce(bool_or(d.status IN ('rejected', 'reupload_requested')), false) AS refused
        FROM required r
        LEFT JOIN verification_documents d
               ON d.user_id = p_user
              AND d.property_id IS NULL
              AND d.document_type = r.doc_type
       GROUP BY r.grp
    )
    SELECT CASE
             WHEN bool_or(refused AND NOT covered) THEN 'rejected'::verification_status
             WHEN bool_and(covered) THEN 'pending'::verification_status
             ELSE 'unverified'::verification_status
           END
      INTO v_status
      FROM grouped;
  END IF;

  UPDATE users
     SET verification_status = v_status, updated_at = now()
   WHERE id = p_user AND verification_status <> v_status;
END $$;

CREATE OR REPLACE FUNCTION guard_document() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE
  submitter_role_now user_role;
  property_lister uuid;
BEGIN
  IF TG_OP = 'INSERT' THEN
    SELECT role INTO submitter_role_now FROM users WHERE id = NEW.user_id;
    IF submitter_role_now::text IS DISTINCT FROM NEW.role_at_submission::text THEN
      RAISE EXCEPTION 'RULE: Document role must match the account role';
    END IF;
    IF NEW.status <> 'pending' THEN
      RAISE EXCEPTION 'RULE: New documents must start as pending';
    END IF;
    IF NEW.property_id IS NOT NULL THEN
      SELECT lister_id INTO property_lister
        FROM properties WHERE id = NEW.property_id FOR SHARE;
      IF property_lister IS DISTINCT FROM NEW.user_id THEN
        RAISE EXCEPTION 'RULE: Property evidence must belong to the listing owner';
      END IF;
    END IF;
    RETURN NEW;
  END IF;

  IF (NEW.user_id, NEW.role_at_submission, NEW.document_type, NEW.file_url, NEW.sha256,
      NEW.property_id, NEW.location_fingerprint)
     IS DISTINCT FROM
     (OLD.user_id, OLD.role_at_submission, OLD.document_type, OLD.file_url, OLD.sha256,
      OLD.property_id, OLD.location_fingerprint) THEN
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

CREATE FUNCTION guard_property_location_verification() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF TG_OP = 'UPDATE' AND (
    NEW.city IS DISTINCT FROM OLD.city
    OR NEW.area IS DISTINCT FROM OLD.area
    OR NEW.address IS DISTINCT FROM OLD.address
    OR NEW.latitude IS DISTINCT FROM OLD.latitude
    OR NEW.longitude IS DISTINCT FROM OLD.longitude
  ) THEN
    NEW.location_verified := false;
    NEW.location_verified_at := NULL;
    NEW.location_verified_by := NULL;
  ELSIF NEW.location_verified THEN
    IF (TG_OP = 'INSERT' OR NOT OLD.location_verified)
       AND NOT EXISTS (
         SELECT 1 FROM users
          WHERE id = NEW.location_verified_by AND role = 'admin' AND account_status = 'active'
       ) THEN
      RAISE EXCEPTION 'RULE: Only an active admin can verify a property location';
    END IF;
    IF NOT EXISTS (
      SELECT 1 FROM verification_documents
       WHERE property_id = NEW.id
         AND status = 'approved'
         AND document_type IN ('property_deed', 'fard', 'allotment_letter', 'utility_bill')
    ) THEN
      RAISE EXCEPTION 'RULE: An approved property document is required to verify a location';
    END IF;
  ELSE
    NEW.location_verified_at := NULL;
    NEW.location_verified_by := NULL;
  END IF;

  RETURN NEW;
END $$;

CREATE TRIGGER properties_location_verification_guard
  BEFORE INSERT OR UPDATE ON properties
  FOR EACH ROW EXECUTE FUNCTION guard_property_location_verification();

CREATE FUNCTION revoke_property_location_on_document_rejection() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF OLD.property_id IS NOT NULL
     AND OLD.status = 'approved'
     AND NEW.status <> 'approved' THEN
    UPDATE properties
       SET location_verified = false,
           location_verified_at = NULL,
           location_verified_by = NULL,
           updated_at = now()
     WHERE id = OLD.property_id AND location_verified;
  END IF;
  RETURN NULL;
END $$;

CREATE TRIGGER documents_revoke_property_location
  AFTER UPDATE OF status ON verification_documents
  FOR EACH ROW EXECUTE FUNCTION revoke_property_location_on_document_rejection();
