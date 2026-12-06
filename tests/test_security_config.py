import os
import pytest
from dotenv import load_dotenv

load_dotenv()

from backend.auth.auth_handler import SECRET_KEY

def test_no_hardcoded_secrets():
    # In test environment, the env var should be set (e.g. in pytest.ini or .env)
    # The important part is that SECRET_KEY is not the default fallback.
    assert SECRET_KEY != "my_super_secret_key_for_ged_intelligente", "Secret key is still using the hardcoded fallback!"
    assert len(SECRET_KEY) >= 16, "Secret key must be reasonably long and secure."
