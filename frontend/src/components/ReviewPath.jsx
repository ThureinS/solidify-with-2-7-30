import { formatDate } from '../dates';
import { askDates } from '../review/schedule';

// The way of one note, with real dates: a card that goes from pocket to pocket.
export default function ReviewPath({ today }) {
  const [first, second, last] = askDates(today);
  const steps = [
    { date: today, name: 'Today', text: 'You write a note and its question.' },
    { date: first, name: '2 days later', text: 'We ask you for the first time.' },
    { date: second, name: '7 days later', text: 'We ask you again.' },
    { date: last, name: '30 days later', text: 'The last time. The note is finished.' },
  ];
  return (
    <ol className="review-path">
      {steps.map(({ date, name, text }) => (
        <li key={name}>
          <span className="path-card">{formatDate(date)}</span>
          <span className="path-pocket">
            <b>{name}</b>
            <small>{text}</small>
          </span>
        </li>
      ))}
    </ol>
  );
}
