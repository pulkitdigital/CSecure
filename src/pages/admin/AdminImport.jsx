import { useState } from "react";
import { exportBackup, getProducts, importSampleCatalogue, normalizeImport, runImport } from "../../lib/api";
import { CSV_HELP, SAMPLE_PRODUCTS, csvToImport, productsToCsv } from "../../lib/csv";
import { Download } from "../../components/Icons";

const EXAMPLE = `{
  "categories": [
    { "name": "Room Heaters", "slug": "room-heaters", "description": "Quartz, halogen and fan heaters", "order": 1 }
  ],
  "products": [
    {
      "title": "Quartz Room Heater 400W/800W",
      "sku": "CSECURE-001",
      "category": "room-heaters",
      "shortDescription": "Two-tube quartz heater with tip-over safety.",
      "price": 1499,
      "mrp": 1999,
      "warranty": "1 Year",
      "features": ["2 Quartz Tubes", "Tip-over Safety"],
      "highlights": [{ "title": "Tip-over safety", "text": "Power cuts off if the heater falls." }],
      "specs": { "Power": "400W / 800W" },
      "colours": [{ "name": "Black", "hex": "#111111" }],
      "imageUrl": "https://…/heater.webp",
      "published": true
    }
  ]
}`;

function downloadFile(name, text, type) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([text], { type }));
  a.download = name;
  a.click();
  URL.revokeObjectURL(a.href);
}

const today = () => new Date().toISOString().slice(0, 10);

function Summary({ result }) {
  const row = (label, r) => `${label}: ${r.created} created, ${r.updated} updated, ${r.skipped} skipped`;
  return (
    <div className="a-alert success">
      Import finished.
      <ul className="a-list">
        <li>{row("Categories", result.categories)}</li>
        <li>{row("Products", result.products)}</li>
      </ul>
    </div>
  );
}

export default function AdminImport() {
  const [fileName, setFileName] = useState("");
  const [parsed, setParsed] = useState(null); // { data, errors }
  const [mode, setMode] = useState("create");
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");

  const onFile = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setResult(null);
    setError("");
    setFileName(file.name);
    const isCsv = /\.csv$/i.test(file.name) || file.type === "text/csv";
    try {
      const text = await file.text();
      setParsed(normalizeImport(isCsv ? csvToImport(text) : JSON.parse(text)));
    } catch (err) {
      setParsed(null);
      setError(isCsv ? `${file.name}: ${err.message}` : `${file.name} is not valid JSON.`);
    }
  };

  const doImport = async () => {
    setBusy(true);
    setError("");
    try {
      setResult(await runImport(parsed.data, mode));
      setParsed(null);
      setFileName("");
    } catch (err) {
      setError(err.message || "Import failed.");
    } finally {
      setBusy(false);
    }
  };

  const doExport = async () => {
    setBusy(true);
    try {
      const data = await exportBackup();
      downloadFile(`csecure-backup-${today()}.json`, JSON.stringify(data, null, 2), "application/json");
    } catch (err) {
      setError(err.message || "Export failed.");
    } finally {
      setBusy(false);
    }
  };

  const doCsvExport = async () => {
    setBusy(true);
    try {
      downloadFile(`csecure-products-${today()}.csv`, productsToCsv(await getProducts()), "text/csv;charset=utf-8");
    } catch (err) {
      setError(err.message || "Export failed.");
    } finally {
      setBusy(false);
    }
  };

  const downloadSample = () => downloadFile("csecure-products-sample.csv", productsToCsv(SAMPLE_PRODUCTS), "text/csv;charset=utf-8");

  const loadSample = async () => {
    if (!window.confirm("Add the built-in CSecure catalogue? Existing items with the same slug are kept as they are.")) return;
    setBusy(true);
    setError("");
    try {
      setResult(await importSampleCatalogue("create"));
    } catch (err) {
      setError(err.message || "Could not load the catalogue.");
    } finally {
      setBusy(false);
    }
  };

  const data = parsed?.data;

  return (
    <>
      <div className="a-head">
        <div>
          <h1>Import / Export</h1>
          <p>Add many products at once from a CSV (Excel / Google Sheets) or JSON file, or download a backup.</p>
        </div>
      </div>

      {error && <div className="a-alert" role="alert">{error}</div>}
      {result && <Summary result={result} />}

      <div className="a-cols">
        <div className="a-form">
          <div className="a-section">
            <h2>1. Choose a CSV or JSON file</h2>
            <p style={{ color: "var(--muted)", fontSize: 14, marginBottom: 14 }}>
              New here? Download the sample CSV, fill one product per row in Excel or Google Sheets,
              save it as CSV and upload it here.
            </p>
            <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
              <label className="a-btn file-btn">
                {fileName ? `Selected: ${fileName}` : "Choose .csv or .json file"}
                <input type="file" accept=".csv,text/csv,application/json,.json" onChange={onFile} disabled={busy} />
              </label>
              <button className="a-btn" onClick={downloadSample} disabled={busy}><Download /> Download sample CSV</button>
            </div>

            {parsed && (
              <div style={{ marginTop: 18 }}>
                <div className="a-alert info">
                  Found <b>{data.categories.length}</b> categories and <b>{data.products.length}</b> products.
                  {data.products.filter((p) => !p.imageUrl).length > 0 &&
                    ` ${data.products.filter((p) => !p.imageUrl).length} products have no image and will be saved as drafts unless they already have one.`}
                </div>
                {parsed.errors.length > 0 && (
                  <div className="a-alert">
                    {parsed.errors.length} row{parsed.errors.length === 1 ? "" : "s"} will be skipped:
                    <ul className="a-list">{parsed.errors.slice(0, 10).map((m) => <li key={m}>{m}</li>)}</ul>
                  </div>
                )}

                <h2 style={{ fontSize: 16, color: "var(--gold-2)", margin: "18px 0 4px" }}>2. Choose how to import</h2>
                <div className="radio-row">
                  <label><input type="radio" name="mode" checked={mode === "create"} onChange={() => setMode("create")} /> Only add new (skip existing slugs)</label>
                  <label><input type="radio" name="mode" checked={mode === "upsert"} onChange={() => setMode("upsert")} /> Add new and update existing</label>
                </div>
                <button
                  className="a-btn gold"
                  disabled={busy || (data.categories.length === 0 && data.products.length === 0)}
                  onClick={doImport}
                >
                  {busy ? "Importing…" : "Run import"}
                </button>
              </div>
            )}
          </div>

          <div className="a-section">
            <h2>Backup</h2>
            <p style={{ color: "var(--muted)", fontSize: 14, marginBottom: 14 }}>
              <b>Products CSV</b>: every product in the sample's format. Edit it and upload it again with
              "Add new and update existing" to change many products at once.
              <br /><b>Full backup</b>: every category and product as JSON.
            </p>
            <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
              <button className="a-btn" onClick={doCsvExport} disabled={busy}><Download /> Download products CSV</button>
              <button className="a-btn" onClick={doExport} disabled={busy}><Download /> Download full backup</button>
              <button className="a-btn" onClick={loadSample} disabled={busy}>Load CSecure sample catalogue</button>
            </div>
          </div>
        </div>

        <div className="a-section">
          <h2>CSV columns</h2>
          <p style={{ color: "var(--muted)", fontSize: 14, marginBottom: 10 }}>
            First row = column names (keep them as in the sample). One product per row. Only <b>title</b> is required.
          </p>
          <table className="a-table" style={{ marginBottom: 20 }}>
            <tbody>
              {CSV_HELP.map(([name, text]) => (
                <tr key={name}><td style={{ whiteSpace: "nowrap" }}><b>{name}</b></td><td>{text}</td></tr>
              ))}
            </tbody>
          </table>
          <h2>JSON format</h2>
          <ul className="a-list" style={{ marginBottom: 14 }}>
            <li><b>title</b> is required. <b>slug</b> is made from the title if left out.</li>
            <li><b>category</b> can be a category slug or name; a missing category is created.</li>
            <li><b>specs</b> can be an object or a list of {"{ key, value }"}.</li>
            <li>Products without an image are imported as drafts. Add images later from Products, then Edit.</li>
            <li>Updating never removes images that were already added in the admin.</li>
          </ul>
          <pre className="a-code">{EXAMPLE}</pre>
        </div>
      </div>
    </>
  );
}
