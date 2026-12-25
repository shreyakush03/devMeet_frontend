export const PASSWORD_RULE = "Password needs 8+ characters with an uppercase letter, lowercase letter, number and symbol";

// same rule as the backend (validator.isStrongPassword)
export const isStrongPassword = (password) =>
  password.length >= 8 && /[a-z]/.test(password) && /[A-Z]/.test(password)
    && /[0-9]/.test(password) && /[-#!$@£%^&*()_+|~=`{}[\]:";'<>?,./\\ ]/.test(password);
