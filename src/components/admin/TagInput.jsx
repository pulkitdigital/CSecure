import { useState } from "react";
import { Close } from "../Icons";

/** Chips input: type a value and press Enter or comma. */
export default function TagInput({ id, value, onChange, suggestions = [], placeholder }) {
  const [text, setText] = useState("");
  const listId = `${id}-suggestions`;

  const add = (raw) => {
    const t = raw.trim().replace(/,$/, "").trim();
    if (!t) return;
    if (!value.some((v) => v.toLowerCase() === t.toLowerCase())) onChange([...value, t]);
    setText("");
  };

  return (
    <div className="a-tags">
      {value.map((tag) => (
        <span key={tag}>
          {tag}
          <button type="button" aria-label={`Remove ${tag}`} onClick={() => onChange(value.filter((v) => v !== tag))}><Close /></button>
        </span>
      ))}
      <input
        id={id}
        list={listId}
        value={text}
        placeholder={value.length ? "" : placeholder}
        onChange={(e) => {
          if (e.target.value.endsWith(",")) add(e.target.value);
          else setText(e.target.value);
        }}
        onKeyDown={(e) => {
          if (e.key === "Enter") {
            e.preventDefault();
            add(text);
          } else if (e.key === "Backspace" && !text && value.length) {
            onChange(value.slice(0, -1));
          }
        }}
        onBlur={() => add(text)}
      />
      <datalist id={listId}>
        {suggestions.filter((s) => !value.includes(s)).map((s) => <option key={s} value={s} />)}
      </datalist>
    </div>
  );
}
