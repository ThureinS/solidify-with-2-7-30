import { useState } from 'react';
import ReviewPath from '../components/ReviewPath';
import { todayLocal } from '../dates';
import Button from '../ui/Button';
import Checkbox from '../ui/Checkbox';
import ChoiceBar from '../ui/ChoiceBar';
import ConfirmDialog from '../ui/ConfirmDialog';
import Field from '../ui/Field';
import Icon from '../ui/Icon';
import { ICONS } from '../ui/icons';
import Problem from '../ui/Problem';
import ReadingPage from '../ui/ReadingPage';
import Sheet from '../ui/Sheet';
import Toast from '../ui/Toast';

const COLOURS = [
  { name: '--background', use: 'The ground of every page' },
  { name: '--dark', use: 'Text, frames, main button' },
  { name: '--accent', use: 'Counts, errors, pockets' },
  { name: '--new', use: 'The card that just moved' },
  { name: '--tint', use: 'Quiet button, hover' },
  { name: '--remembered', use: 'Remembered, main button hover' },
];

const TEXT_SIZES = ['--text-2xl', '--text-xl', '--text-l', '--text-m', '--text-s', '--text-xs'];

// Every shared part of src/ui on one page, drawn by the real components. The
// rules for using them are in docs/design-system.md. Not in the menu: "How it
// works" links here.
export default function DesignSystemPage() {
  const [empty, setEmpty] = useState('');
  const [filled, setFilled] = useState('name@example.com');
  const [wrong, setWrong] = useState('abc');
  const [long, setLong] = useState('');
  const [search, setSearch] = useState('');
  const [picked, setPicked] = useState('active');
  const [isChecked, setIsChecked] = useState(true);
  const [message, setMessage] = useState('');
  const [isAsking, setIsAsking] = useState(false);

  return (
    <ReadingPage title="Design system" lead="The parts every page of Solidify is made of.">
      <Sheet title="Colours">
        <ul className="swatches">
          {COLOURS.map(({ name, use }) => (
            <li key={name}>
              <i style={{ background: `var(${name})` }} />
              <b>{name}</b>
              <small>{use}</small>
            </li>
          ))}
        </ul>
      </Sheet>

      <Sheet title="Text" className="text-sheet">
        {TEXT_SIZES.map((size) => (
          <p key={size} style={{ fontSize: `var(${size})` }}>
            What did you learn? <small>{size}</small>
          </p>
        ))}
      </Sheet>

      <Sheet title="Buttons" className="text-sheet">
        <div className="actions">
          <Button kind="main">Main</Button>
          <Button>Button</Button>
          <Button kind="quiet">
            <Icon name="tomorrow" />
            Quiet
          </Button>
          <Button kind="main" isBusy>
            Saving…
          </Button>
        </div>
      </Sheet>

      <Sheet title="Fields" className="form">
        <Field label="Empty" example="The example shows after a click" value={empty} onText={setEmpty} />
        <Field label="Filled, with a hint" hint="We never show it" value={filled} onText={setFilled} />
        <Field label="Wrong" error="Use at least 8 characters." value={wrong} onText={setWrong} />
        <Field label="Long text" isLong rows={3} value={long} onText={setLong} />
        <Checkbox label="Checkbox" isChecked={isChecked} onCheck={setIsChecked} />
        <Problem text="A problem of the whole form stands above its button." />
      </Sheet>

      <section className="form">
        <h2>On the green ground</h2>
        <Field label="Search notes" type="search" value={search} onText={setSearch} />
        <ChoiceBar
          label="Show"
          options={[
            { value: 'active', text: 'Active' },
            { value: 'finished', text: 'Finished' },
            { value: 'all', text: 'All' },
          ]}
          picked={picked}
          onPick={setPicked}
        />
      </section>

      <Sheet title="Icons">
        <ul className="icon-list">
          {Object.keys(ICONS).map((name) => (
            <li key={name}>
              <Icon name={name} />
              {name}
            </li>
          ))}
        </ul>
      </Sheet>

      <Sheet title="Messages" className="text-sheet">
        <div className="actions">
          <Button onClick={() => setMessage('Deleted.')}>Show a message</Button>
          <Button onClick={() => setIsAsking(true)}>Ask first</Button>
        </div>
      </Sheet>

      <section className="form">
        <h2>Cards and pockets</h2>
        <ReviewPath today={todayLocal()} />
      </section>

      <Toast message={message} onPress={() => setMessage('')} />
      {isAsking && (
        <ConfirmDialog
          title="Suspend this account?"
          text="Only for something that Undo cannot take back."
          button="Suspend"
          onConfirm={() => setIsAsking(false)}
          onClose={() => setIsAsking(false)}
        />
      )}
    </ReadingPage>
  );
}
