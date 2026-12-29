import bcrypt from 'bcrypt';

export async function checkUserPin(inputPin, hashedPin) {
  if (!inputPin || !hashedPin) return false;
  return await bcrypt.compare(inputPin, hashedPin);
}
