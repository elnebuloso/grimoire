-- The role the account gets when the invitation is accepted. NULL: none.
ALTER TABLE invitations ADD COLUMN role TEXT CHECK (role IN ('admin'));
