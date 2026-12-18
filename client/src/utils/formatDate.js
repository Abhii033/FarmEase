function formatDate(dateValue) {
  return new Date(dateValue).toLocaleDateString('en-IN', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
  });
}

export default formatDate;
