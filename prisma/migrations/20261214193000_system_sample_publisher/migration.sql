ALTER TABLE users
  ADD COLUMN is_system boolean NOT NULL DEFAULT false;

CREATE UNIQUE INDEX users_single_system_sample_publisher_idx
  ON users (is_system) WHERE is_system;

COMMENT ON COLUMN users.is_system IS
  'Internal non-login publisher for prominently labeled sample listings.';

CREATE FUNCTION guard_system_user() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF TG_OP = 'UPDATE' THEN
    IF OLD.is_system THEN
      RAISE EXCEPTION 'RULE: The system sample publisher cannot be modified';
    END IF;
    IF NEW.is_system IS DISTINCT FROM OLD.is_system THEN
      RAISE EXCEPTION 'RULE: System account status cannot be changed';
    END IF;
  END IF;

  IF NEW.is_system AND (
       NEW.email <> 'sample-listings@house-rental.invalid'
       OR NEW.role <> 'home_owner'
       OR NEW.verification_status <> 'unverified'
       OR NEW.account_status <> 'active'
       OR NEW.agency_name IS NOT NULL
     ) THEN
    RAISE EXCEPTION 'RULE: The sample publisher must remain a non-login, unverified owner';
  END IF;

  RETURN NEW;
END $$;

CREATE TRIGGER users_system_guard BEFORE INSERT OR UPDATE ON users
  FOR EACH ROW EXECUTE FUNCTION guard_system_user();

CREATE OR REPLACE FUNCTION guard_property() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE
  lister users%ROWTYPE;
BEGIN
  IF TG_OP = 'UPDATE' AND NEW.lister_id <> OLD.lister_id THEN
    RAISE EXCEPTION 'RULE: A listing cannot be moved to another account';
  END IF;

  SELECT * INTO lister FROM users WHERE id = NEW.lister_id FOR SHARE;

  IF lister.is_system THEN
    IF lister.email <> 'sample-listings@house-rental.invalid'
       OR lister.role <> 'home_owner'
       OR NEW.title NOT LIKE 'Sample - %' THEN
      RAISE EXCEPTION 'RULE: The system publisher may only own labeled sample listings';
    END IF;
  ELSIF lister.role IS NULL OR lister.role NOT IN ('home_owner', 'agent') THEN
    RAISE EXCEPTION 'RULE: Only home owners and agents can create listings';
  END IF;

  NEW.lister_type        := lister.role::text::lister_type;
  NEW.is_verified_lister := (lister.verification_status = 'verified');

  IF NEW.availability_status = 'available' THEN
    IF NOT lister.is_system AND lister.verification_status <> 'verified' THEN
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

CREATE OR REPLACE FUNCTION guard_inquiry() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM users
                  WHERE id = NEW.sender_id AND role = 'tenant' AND account_status = 'active') THEN
    RAISE EXCEPTION 'RULE: Only active tenant accounts can send inquiries';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM properties p
                  JOIN users u ON u.id = p.lister_id
                  WHERE p.id = NEW.property_id AND p.lister_id = NEW.receiver_id
                    AND p.availability_status = 'available'
                    AND NOT u.is_system
                    AND p.title NOT LIKE 'Sample - %') THEN
    RAISE EXCEPTION 'RULE: Inquiries must go to the lister of a real available property';
  END IF;
  RETURN NEW;
END $$;
