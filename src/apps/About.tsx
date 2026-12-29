import { useState } from 'react';
import { profile } from '../content/profile';
import { openApp } from '../lib/actions';
import { useL, useT } from '../lib/store';
import { CatMark } from '../components/icons';
import { Tabs } from './Tabs';

export default function About() {
  const t = useT();
  const l = useL();
  const [tab, setTab] = useState('me');
  return (
    <div className="about">
      <div className="monogram" role="img" aria-label={profile.name}>
        <span>{profile.monogram}</span>
        <i aria-hidden="true" />
      </div>
      <div className="about-main">
        <h3 className="display">{profile.name}</h3>
        <p className="lead">{l(profile.headline)}</p>
        <p className="muted">{l(profile.location)}</p>
        <Tabs id="about" value={tab} onChange={setTab} tabs={[['me', t('aboutTab')], ['off', t('offDutyTab')]]}>
          {tab === 'me' ? (
            <>
              <p className="bio">{l(profile.bio)}</p>
              <p className="muted">{l(profile.languages)}</p>
              <div className="row">
                <button type="button" className="btn" onClick={() => openApp('projects')}>{t('seeProjects')}</button>
                <button type="button" className="btn btn-quiet" onClick={() => openApp('experience')}>{t('seeExperience')}</button>
                <button type="button" className="btn btn-quiet" onClick={() => openApp('resume')}>{t('openCv')}</button>
              </div>
            </>
          ) : (
            <>
              <ul className="plain">{profile.offDuty.map((o) => <li key={o.en}>{l(o)}</li>)}</ul>
              <p className="note"><CatMark size={18} /> {t('namiNote')}</p>
            </>
          )}
        </Tabs>
      </div>
    </div>
  );
}
