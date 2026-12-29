// What to tell a person when a request failed. An error without a status did
// not come from the API: there was no connection. The API writes its messages
// in lower case.
export function problemText(error) {
  if (!error.status) return 'The server did not answer. Try again in a moment.';
  return error.message.charAt(0).toUpperCase() + error.message.slice(1);
}
