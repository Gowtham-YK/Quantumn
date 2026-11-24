import hashlib
legacy_digest = hashlib.md5(b"sample").hexdigest()
legacy_sha = hashlib.sha1(b"sample").hexdigest()
