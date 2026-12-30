// In a LIKE pattern % and _ mean "anything". Here they are normal letters.
function escapeLike(searchText) {
  return searchText.replace(/[\\%_]/g, '\\$&');
}

module.exports = { escapeLike };
