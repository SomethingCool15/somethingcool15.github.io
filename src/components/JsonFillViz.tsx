"use client";
// A JSON config drives the test: each line lights up and fills its field on the claim screen.
// No code changes needed to test a new screen; that's the point.
import { useEffect, useState } from "react";
import { useInView, useReducedMotion } from "@/lib/hooks";
import s from "./Viz.module.css";

const FIELDS = [
  { key: "policyNumber", label: "Policy number", value: "PX-88213" },
  { key: "incidentDate", label: "Incident date", value: "2024-06-12" },
  { key: "vehicleReg", label: "Vehicle registration", value: "HJ19 KXT" },
  { key: "impactPoint", label: "Point of impact", value: "front-left" },
];

export default function JsonFillViz() {
  const [wrap, inView] = useInView<HTMLDivElement>("-10% 0px");
  const reduced = useReducedMotion();
  const [step, setStep] = useState(0); // 0..FIELDS.length (=next)
  const [chars, setChars] = useState(0);

  useEffect(() => {
    if (!inView || reduced) return;
    const field = FIELDS[step];
    const id = setTimeout(() => {
      if (field && chars < field.value.length) setChars((c) => c + 1);
      else if (step < FIELDS.length) { setStep((x) => x + 1); setChars(0); }
      else { setStep(0); setChars(0); } // loop
    }, field ? (chars < field.value.length ? 55 : 380) : 1500);
    return () => clearTimeout(id);
  }, [inView, reduced, step, chars]);

  const shown = (i: number) => (reduced || i < step ? FIELDS[i].value : i === step ? FIELDS[i].value.slice(0, chars) : "");
  const on = (i: number) => !reduced && i === step;

  return (
    <div className={s.viz} ref={wrap}>
      <div className={s.vizHead}>
        <span>claims.config.json → screen CLM-104</span>
        <span className={s.counter}>{reduced ? FIELDS.length : Math.min(step, FIELDS.length)}/{FIELDS.length} fields</span>
      </div>
      <div className={s.jf}>
        <pre className={s.code} aria-label="JSON test configuration">
          <span>{"{"}</span>
          <span>  <i className={s.k}>&quot;screen&quot;</i>: <i className={s.v}>&quot;CLM-104&quot;</i>,</span>
          <span>  <i className={s.k}>&quot;fields&quot;</i>: {"{"}</span>
          {FIELDS.map((f, i) => (
            <span key={f.key} data-on={on(i)}>    <i className={s.k}>&quot;{f.key}&quot;</i>: <i className={s.v}>&quot;{f.value}&quot;</i>{i < FIELDS.length - 1 ? "," : ""}</span>
          ))}
          <span>  {"}"},</span>
          <span data-on={!reduced && step === FIELDS.length}>  <i className={s.k}>&quot;next&quot;</i>: <i className={s.v}>&quot;CLM-105&quot;</i></span>
          <span>{"}"}</span>
        </pre>
        <div className={s.form} aria-hidden>
          <div className={s.formTitle}>Motor claim · CLM-104</div>
          {FIELDS.map((f, i) => (
            <div className={s.field} key={f.key}>
              <label>{f.label}</label>
              <div className={s.input} data-on={on(i)}>{shown(i)}{on(i) && <i className={s.caret} />}</div>
            </div>
          ))}
          <div className={s.next} data-on={!reduced && step === FIELDS.length}>Continue → CLM-105</div>
        </div>
      </div>
      <div className={s.vizFoot}><span>Add a screen by adding JSON. No code changes.</span></div>
    </div>
  );
}
