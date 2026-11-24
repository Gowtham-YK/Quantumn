from cryptography.hazmat.primitives.asymmetric import rsa, padding
private_key = rsa.generate_private_key(public_exponent=65537, key_size=2048)
signature = private_key.sign(b"payload", padding.PKCS1v15(), None)
