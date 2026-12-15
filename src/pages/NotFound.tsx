import { Link } from "react-router-dom";
import CircuitBackdrop from "../components/CircuitBackdrop";
import { ArrowLeft } from "../components/Icons";
import { useDocumentMeta } from "../lib/hooks";

export default function NotFound() {
  useDocumentMeta("Not found · Shaikh Mohammed Sahil");
  return (
    <div className="notfound-wrap">
      <CircuitBackdrop keepOut={[".notfound > *"]} />
      <section className="notfound" aria-labelledby="nf-title">
        <span className="eyebrow">Error 404</span>
        <h1 id="nf-title" className="notfound-title">
          This floor <em className="alt">hasn&apos;t been built.</em>
        </h1>
        <p>The page you asked for isn&apos;t part of the plan. The rest of the building is open.</p>
        <Link to="/" className="btn btn-solid">
          <ArrowLeft size={16} /> Back to the start
        </Link>
      </section>
    </div>
  );
}
