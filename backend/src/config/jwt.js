const MIN_JWT_SECRET_LENGTH = 32;

const getJwtSecret = () => {
  const secret = process.env.JWT_SECRET;
  return secret && secret.trim().length >= MIN_JWT_SECRET_LENGTH
    ? secret
    : undefined;
};

export default getJwtSecret;
