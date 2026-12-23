'use client';
import { useMemo, useState } from 'react';
import { DomainRecord, themes } from '@/lib/model';
import { renderListingSite } from '@/lib/site-html';
import { createThemePreview } from '@/lib/theme-preview';

export function ThemeCatalog({domains,onUpdate}:{domains:DomainRecord[];onUpdate:(domain:DomainRecord)=>void}){
  const [selection,setSelection]=useState<Record<string,string>>({});
  const [previewTheme,setPreviewTheme]=useState<DomainRecord['theme']|null>(null);
  const preview = useMemo(()=>previewTheme?createThemePreview(previewTheme):null,[previewTheme]);
  const selectedDomain = previewTheme ? domains.find(domain=>domain.id===selection[previewTheme]) : undefined;
  const apply = () => {
    if(previewTheme&&selectedDomain){onUpdate({...selectedDomain,theme:previewTheme});setPreviewTheme(null)}
  };
  return <>
    <div className="page-head"><div><div className="eyebrow">SITE DESIGN</div><h1>Choose your look</h1><p>Preview a complete example site, then apply its theme to one of your domains.</p></div></div>
    <div className="theme-catalog">{themes.map(theme=><article className="theme-card" key={theme.id}>
      <button className={`theme-preview ${theme.id} theme-preview-button`} aria-label={`Preview the ${theme.name} theme`} onClick={()=>setPreviewTheme(theme.id)}>
        <span className="preview-nav"><span>northstar.ai</span><i/></span>
        <span className="preview-copy"><small>PREMIUM DOMAIN · FOR SALE</small><b>{theme.id==='luxe'?'A name that opens doors.':theme.id==='launch'?'Build what comes next.':'Find your next beginning.'}</b><span>Make it yours today.</span><i>Inquire about this domain →</i></span>
        <span className="preview-shape"/><span className="preview-open-label">Open full preview ↗</span>
      </button>
      <div className="theme-card-info"><div><span className="theme-category">{theme.category}</span><h3>{theme.name}</h3><p>{theme.description}</p></div></div>
      <div className="theme-apply"><select aria-label={`Choose a domain for the ${theme.name} theme`} value={selection[theme.id]||''} onChange={event=>setSelection({...selection,[theme.id]:event.target.value})}><option value="">Choose domain</option>{domains.map(domain=><option key={domain.id} value={domain.id}>{domain.name}</option>)}</select><button className="btn-secondary" disabled={!selection[theme.id]} onClick={()=>{const domain=domains.find(item=>item.id===selection[theme.id]);if(domain)onUpdate({...domain,theme:theme.id})}}>Apply</button><button className="text-link" onClick={()=>setPreviewTheme(theme.id)}>Full preview</button></div>
    </article>)}</div>
    {preview&&previewTheme&&<div className="overlay theme-preview-overlay" onMouseDown={()=>setPreviewTheme(null)}><section className="modal modal-wide theme-preview-modal" aria-label={`${themes.find(theme=>theme.id===previewTheme)?.name} theme preview`} onMouseDown={event=>event.stopPropagation()}>
      <div className="modal-head"><div><div className="eyebrow">FULL PAGE THEME PREVIEW</div><h2>{themes.find(theme=>theme.id===previewTheme)?.name}</h2><p>Example listing with hero, content sections, FAQs, contact form, and footer. Preview form submissions are disabled.</p></div><button className="close" aria-label="Close preview" onClick={()=>setPreviewTheme(null)}>×</button></div>
      <div className="preview-toolbar"><span>EXAMPLE SITE · FULL PAGE</span><span>northstar.ai</span></div>
      <iframe className="site-preview-frame theme-preview-frame" title={`${previewTheme} theme full page preview`} srcDoc={renderListingSite(preview)} sandbox="allow-scripts allow-forms"/>
      <div className="modal-actions theme-preview-actions"><label className="edit-field"><span>Apply this theme to</span><select value={selection[previewTheme]||''} onChange={event=>setSelection({...selection,[previewTheme]:event.target.value})}><option value="">Choose a domain</option>{domains.map(domain=><option key={domain.id} value={domain.id}>{domain.name}</option>)}</select></label><button className="btn-secondary" onClick={()=>setPreviewTheme(null)}>Close</button><button className="btn-primary" disabled={!selectedDomain} onClick={apply}>Apply theme</button></div>
    </section></div>}
  </>;
}
