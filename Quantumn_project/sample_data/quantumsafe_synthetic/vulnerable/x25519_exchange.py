from cryptography.hazmat.primitives.asymmetric import x25519
private_key = x25519.X25519PrivateKey.generate()
peer_key = x25519.X25519PrivateKey.generate()
shared_secret = private_key.exchange(peer_key.public_key())
