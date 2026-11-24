from Crypto.PublicKey import RSA
from Crypto.Cipher import AES, PKCS1_OAEP
from Crypto.Signature import ECDSA
from cryptography.hazmat.primitives.asymmetric import ec, rsa
from cryptography.hazmat.primitives import hashes
import hashlib

def generate_rsa_key():
    key = RSA.generate(2048)
    return key

def encrypt_with_rsa(public_key, data):
    cipher = PKCS1_OAEP.new(public_key)
    ciphertext = cipher.encrypt(data)
    return ciphertext

def generate_ecdsa_key():
    key = ec.generate_private_key(ec.SECP256R1())
    return key

def sign_data(private_key, data):
    signature = private_key.sign(data, ec.ECDSA(hashes.SHA256()))
    return signature

def hash_data(data):
    md5_hash = hashlib.md5(data).hexdigest()
    sha1_hash = hashlib.sha1(data).hexdigest()
    sha256_hash = hashlib.sha256(data).hexdigest()
    return md5_hash, sha1_hash, sha256_hash

def encrypt_with_aes(data):
    key_128 = b'0123456789abcdef'
    cipher = AES.new(key_128, AES.MODE_CBC)
    ciphertext = cipher.encrypt(data)
    return ciphertext
