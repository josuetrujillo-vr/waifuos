import { useState } from 'react';
import { useLang } from '../../lib/store';

const copy = {
  es: {
    steps: ['Marca', 'Solicitud', 'Revisión', 'Historial'],
    scan: 'El quiosco muestra un código que cambia cada 30 segundos. Ana lo escanea al llegar.',
    scanBtn: 'Escanear código',
    clocked: 'Entrada registrada: 9:14. La hora la puso el servidor.',
    ask: 'Ana llegó tarde por una cita médica y envía una incidencia.',
    askBtn: 'Enviar incidencia',
    review: 'Luis administra la empresa y ve la solicitud pendiente.',
    approve: 'Aprobar',
    reject: 'Rechazar',
    done: { ok: 'Incidencia aprobada por Luis. La marca de las 9:14 no cambia.', no: 'Incidencia rechazada por Luis. La marca de las 9:14 no cambia.' },
    log: 'No se puede revisar dos veces y todo queda en la bitácora.',
    again: 'Empezar de nuevo',
  },
  en: {
    steps: ['Clock in', 'Request', 'Review', 'History'],
    scan: 'The kiosk shows a code that changes every 30 seconds. Ana scans it on arrival.',
    scanBtn: 'Scan code',
    clocked: 'Entry recorded: 9:14. The server set the time.',
    ask: 'Ana was late because of a medical appointment and sends an incident.',
    askBtn: 'Send incident',
    review: 'Luis manages the company and sees the pending request.',
    approve: 'Approve',
    reject: 'Reject',
    done: { ok: 'Incident approved by Luis. The 9:14 entry does not change.', no: 'Incident rejected by Luis. The 9:14 entry does not change.' },
    log: 'It can’t be reviewed twice, and everything stays in the log.',
    again: 'Start again',
  },
};

/** Recorrido de Qrono, del registro a la revisión de una incidencia. */
export default function Attendance() {
  const c = copy[useLang()];
  const [step, setStep] = useState(0);
  const [ok, setOk] = useState(true);
  const decide = (v: boolean) => {
    setOk(v);
    setStep(3);
  };
  return (
    <div>
      <ol className="steps">{c.steps.map((s, i) => <li key={s} aria-current={i === step ? 'step' : undefined} data-done={i < step}>{s}</li>)}</ol>
      <div className="demo-card" aria-live="polite">
        {step === 0 && <><p>{c.scan}</p><button type="button" className="btn" onClick={() => setStep(1)}>{c.scanBtn}</button></>}
        {step === 1 && <><p><b>{c.clocked}</b></p><p>{c.ask}</p><button type="button" className="btn" onClick={() => setStep(2)}>{c.askBtn}</button></>}
        {step === 2 && <><p>{c.review}</p><div className="row"><button type="button" className="btn" onClick={() => decide(true)}>{c.approve}</button><button type="button" className="btn btn-quiet" onClick={() => decide(false)}>{c.reject}</button></div></>}
        {step === 3 && <><p><b>{ok ? c.done.ok : c.done.no}</b></p><p>{c.log}</p><button type="button" className="btn btn-quiet" onClick={() => setStep(0)}>{c.again}</button></>}
      </div>
    </div>
  );
}
