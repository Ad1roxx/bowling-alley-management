import { formatTime } from "../utils/dates";

function ErrorMessage({ error }) {
  if (!error) return null;

  return (
    <div className="alert alert-error" role="alert">
      <strong>{error.message}</strong>
      {error.details?.length > 0 && (
        <ul>
          {error.details.map((detail, index) => (
            <li key={index}>
              {detail.field && <code>{detail.field}</code>} {detail.message || describeDetail(detail)}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

// Overlap conflicts send the clashing booking's times instead of a message.
function describeDetail(detail) {
  if (detail.start && detail.end) {
    return `Clashes with a booking from ${formatTime(detail.start)} to ${formatTime(detail.end)}`;
  }
  return JSON.stringify(detail);
}

export default ErrorMessage;
