import { USERNAME_PATTERN, USERNAME_RULE } from '../utils/username'

// lowercases as the user types; `hint` is shown once the value follows the rule
const UsernameField = ({ value, onChange, hint }) => {
  const handleChange = (e) => {
    const input = e.target;
    const { selectionStart, selectionEnd } = input;
    input.value = input.value.toLowerCase();
    input.setSelectionRange(selectionStart, selectionEnd); // keep the caret in place
    onChange(input.value);
  }

  return (
    <fieldset className="fieldset">
      <legend className="fieldset-legend">Username</legend>
      <input
        type="text"
        className="input w-full"
        aria-label="Username"
        autoComplete="username"
        autoCapitalize="none"
        spellCheck={false}
        maxLength={20}
        value={value}
        onChange={handleChange} />
      <div aria-live="polite">
        {value && !USERNAME_PATTERN.test(value) ? <p className="label whitespace-normal">{USERNAME_RULE}</p> : hint}
      </div>
    </fieldset>
  )
}

export default UsernameField
