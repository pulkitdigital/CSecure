import { Plus } from "../Icons";

// Small repeatable-row editors used by the product form.

export function SpecsEditor({ value, onChange, keySuggestions = [] }) {
  const update = (i, key, v) => onChange(value.map((r, j) => (j === i ? { ...r, [key]: v } : r)));
  return (
    <div className="a-rows">
      {value.map((row, i) => (
        <div className="a-row" key={i}>
          <input list="spec-keys" placeholder="Name, e.g. Power" value={row.key} onChange={(e) => update(i, "key", e.target.value)} />
          <input placeholder="Value, e.g. 2000W" value={row.value} onChange={(e) => update(i, "value", e.target.value)} />
          <button type="button" className="a-btn sm danger" onClick={() => onChange(value.filter((_, j) => j !== i))}>Remove</button>
        </div>
      ))}
      <datalist id="spec-keys">
        {keySuggestions.map((k) => <option key={k} value={k} />)}
      </datalist>
      <div>
        <button type="button" className="a-btn sm" onClick={() => onChange([...value, { key: "", value: "" }])}><Plus /> Add specification</button>
      </div>
    </div>
  );
}

export function ColoursEditor({ value, onChange }) {
  const update = (i, key, v) => onChange(value.map((r, j) => (j === i ? { ...r, [key]: v } : r)));
  return (
    <div className="a-rows">
      {value.map((row, i) => (
        <div className="a-row colour" key={i}>
          <input placeholder="Colour name, e.g. Red" value={row.name} onChange={(e) => update(i, "name", e.target.value)} />
          <input type="color" value={row.hex || "#cccccc"} onChange={(e) => update(i, "hex", e.target.value)} aria-label="Pick colour" />
          <button type="button" className="a-btn sm danger" onClick={() => onChange(value.filter((_, j) => j !== i))}>Remove</button>
        </div>
      ))}
      <div>
        <button type="button" className="a-btn sm" onClick={() => onChange([...value, { name: "", hex: "#d4af37" }])}><Plus /> Add colour</button>
      </div>
    </div>
  );
}

export function HighlightsEditor({ value, onChange }) {
  const update = (i, key, v) => onChange(value.map((r, j) => (j === i ? { ...r, [key]: v } : r)));
  return (
    <div className="a-rows">
      {value.map((row, i) => (
        <div className="a-row" key={i}>
          <input placeholder="Heading, e.g. Tip-over safety" value={row.title} onChange={(e) => update(i, "title", e.target.value)} />
          <input placeholder="One line explaining it" value={row.text} onChange={(e) => update(i, "text", e.target.value)} />
          <button type="button" className="a-btn sm danger" onClick={() => onChange(value.filter((_, j) => j !== i))}>Remove</button>
        </div>
      ))}
      <div>
        <button type="button" className="a-btn sm" onClick={() => onChange([...value, { title: "", text: "" }])}><Plus /> Add highlight</button>
      </div>
    </div>
  );
}
