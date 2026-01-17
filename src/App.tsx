import { useState, useEffect } from 'react';
import { Search, Film, Tv, Gamepad2, MessageSquare, Send, Loader2, Share2, Copy, Check, TrendingUp, ChevronDown, ChevronRight } from 'lucide-react';

interface Media {
  id: string;
  title: string;
  type: string;
  season?: string;
  year: number;
  score: number;
  summary: string;
  contentBreakdown?: any;
  suggestedAge?: string;
  lastRefreshed?: string;
  manuallyEdited?: boolean;
}

export default function App() {
  const [activeTab, setActiveTab] = useState('all');
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState<Media | null>(null);
  const [library, setLibrary] = useState<Media[]>([]);
  const [comments, setComments] = useState<any>({});
  const [notes, setNotes] = useState<any>({});
  const [newComment, setNewComment] = useState('');
  const [name, setName] = useState('');
  const [analyzing, setAnalyzing] = useState(false);
  const [title, setTitle] = useState('');
  const [type, setType] = useState('movie');
  const [season, setSeason] = useState('all');
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [editScore, setEditScore] = useState(false);
  const [manual, setManual] = useState(0);
  const [noteModal, setNoteModal] = useState(false);
  const [noteCat, setNoteCat] = useState('');
  const [noteText, setNoteText] = useState('');
  const [noteName, setNoteName] = useState('');
  const [verifying, setVerifying] = useState(false);
  const [expanded, setExpanded] = useState<any>({});

  useEffect(() => { load(); }, []);

  const load = () => {
    try {
      const l = localStorage.getItem('lib');
      const c = localStorage.getItem('comm');
      const n = localStorage.getItem('notes');
      if (l) setLibrary(JSON.parse(l));
      if (c) setComments(JSON.parse(c));
      if (n) setNotes(JSON.parse(n));
    } catch (e) {}
  };

  const save = (l: Media[], c: any, n: any = null) => {
    try {
      localStorage.setItem('lib', JSON.stringify(l));
      localStorage.setItem('comm', JSON.stringify(c));
      if (n) localStorage.setItem('notes', JSON.stringify(n));
    } catch (e) {}
  };

  const prompt = (t: string, s: string) => `Analyze ${t} using POINT SYSTEM.${s}
+1=LGBTQ+ side, +2=LGBTQ+ main, +3=LGBTQ+ romance, +2=trans, +1=social justice, +2=climate, +1=corporate villain, +1=non-trad family, +1=disability
0=working moms, dads, emotions, female leads, diversity alone
Examples: Bluey=0, Camp Cretaceous(corp+LGBTQ+)=4

SUMMARY: Write 5-7 comprehensive sentences explaining the score with specific examples. For TV shows, cite episodes (e.g., "S2E5 at 12:30"). For movies, cite timestamps (e.g., "At 45:20"). Be detailed and specific.

CONTENT BREAKDOWN: For EACH category, provide specific examples with timestamps/episodes.

JSON: {"score":X,"summary":"5-7 detailed sentences","contentBreakdown":{"violence":"desc","sexualContent":"desc","language":"desc","matureThemes":"desc","lgbtqContent":"desc","politicalThemes":"desc","religiousContent":"desc"},"suggestedAge":"X+"}`;

  const analyze = async (t: string, ty: string) => {
    if (!t.trim()) return setError('Enter title');
    setAnalyzing(true);
    setError('');
    try {
      let tgt = `${ty} "${t}"`;
      let si = '';
      if (ty === 'tv' && season !== 'all') {
        tgt += ` Season ${season}`;
        si = ` Focus S${season}.`;
      }
      const r = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          model: "claude-sonnet-4-20250514",
          max_tokens: 2000,
          system: "JSON only.",
          messages: [{ role: "user", content: prompt(tgt, si) }]
        })
      });
      const d = await r.json();
      let txt = d.content.find((c: any) => c.type === 'text')?.text || '';
      txt = txt.replace(/```json|```/g, '');
      const m = txt.match(/\{[\s\S]*\}/);
      if (m) txt = m[0];
      const res = JSON.parse(txt.trim());
      const ex = library.find(i => i.title.toLowerCase() === t.toLowerCase() && i.type === ty && i.season === (ty === 'tv' ? season : null));
      let newM: Media, upd: Media[];
      if (ex) {
        newM = { ...ex, ...res, lastRefreshed: new Date().toLocaleString() };
        upd = library.map(i => i.id === ex.id ? newM : i);
      } else {
        newM = { id: Date.now().toString(), title: t, type: ty, season: ty === 'tv' ? season : undefined, year: 2025, ...res };
        upd = [...library, newM];
      }
      setLibrary(upd);
      save(upd, comments, notes);
      setTitle('');
      setSeason('all');
      setSelected(newM);
    } catch (e: any) {
      setError(`Error: ${e.message}`);
    } finally {
      setAnalyzing(false);
    }
  };

  const refresh = async () => {
    if (!selected) return;
    if (selected.manuallyEdited && !window.confirm('Override manual?')) return;
    setRefreshing(true);
    try {
      let tgt = `${selected.type} "${selected.title}"`;
      let si = '';
      if (selected.type === 'tv' && selected.season && selected.season !== 'all') {
        tgt += ` Season ${selected.season}`;
        si = ` Focus S${selected.season}.`;
      }
      const r = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          model: "claude-sonnet-4-20250514",
          max_tokens: 2000,
          system: "JSON only.",
          messages: [{ role: "user", content: prompt(tgt, si) }]
        })
      });
      const d = await r.json();
      let txt = d.content.find((c: any) => c.type === 'text')?.text || '';
      txt = txt.replace(/```json|```/g, '');
      const m = txt.match(/\{[\s\S]*\}/);
      if (m) txt = m[0];
      const res = JSON.parse(txt.trim());
      const upd = library.map(i => i.id === selected.id ? { ...i, ...res, lastRefreshed: new Date().toLocaleString(), manuallyEdited: false } : i);
      setLibrary(upd);
      setSelected(upd.find(i => i.id === selected.id) || null);
      save(upd, comments, notes);
    } catch (e: any) {
      setError(`Error: ${e.message}`);
    } finally {
      setRefreshing(false);
    }
  };

  const addComm = () => {
    if (!newComment.trim() || !selected) return;
    const u = { ...comments, [selected.id]: [...(comments[selected.id] || []), { id: Date.now().toString(), name: name.trim() || 'Anonymous', text: newComment, time: new Date().toLocaleString() }] };
    setComments(u);
    save(library, u, notes);
    setNewComment('');
  };

  const submitNote = async () => {
    if (!noteText.trim() || !noteName.trim() || !selected) return alert('Enter name and note');
    setVerifying(true);
    try {
      const r = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          model: "claude-sonnet-4-20250514",
          max_tokens: 500,
          system: "JSON only.",
          messages: [{ role: "user", content: `Verify: "${noteText}" for ${selected.title}. JSON: {"verified":true/false}` }]
        })
      });
      const d = await r.json();
      let txt = d.content.find((c: any) => c.type === 'text')?.text || '';
      const m = txt.match(/\{[\s\S]*\}/);
      if (m) txt = m[0];
      const v = JSON.parse(txt.trim());
      const k = `${selected.id}_${noteCat}`;
      const nt = { id: Date.now().toString(), name: noteName, text: noteText, verified: v.verified, time: new Date().toLocaleString() };
      let upL = library;
      if (v.verified && noteCat === 'lgbtqContent') {
        const pts = /romantic|relationship/i.test(noteText) ? 3 : /main/i.test(noteText) ? 2 : 1;
        upL = library.map(i => i.id === selected.id ? { ...i, score: Math.min(10, i.score + pts), contentBreakdown: { ...i.contentBreakdown, lgbtqContent: (i.contentBreakdown?.lgbtqContent || '') + ` [+${noteText}]` } } : i);
        setLibrary(upL);
        setSelected(upL.find(i => i.id === selected.id) || null);
      }
      const upN = { ...notes, [k]: [...(notes[k] || []), nt] };
      setNotes(upN);
      save(upL, comments, upN);
      setNoteText('');
      setNoteName('');
      setNoteModal(false);
    } catch {
      const k = `${selected.id}_${noteCat}`;
      const upN = { ...notes, [k]: [...(notes[k] || []), { id: Date.now().toString(), name: noteName, text: noteText, verified: false, time: new Date().toLocaleString() }] };
      setNotes(upN);
      save(library, comments, upN);
      setNoteText('');
      setNoteName('');
      setNoteModal(false);
    } finally {
      setVerifying(false);
    }
  };

  const Box = ({ cat, color, label, content }: any) => {
    if (!selected) return null;
    const k = `${selected.id}_${cat}`;
    const ns = notes[k] || [];
    const ex = expanded[cat];
    return (
      <div className={`p-3 bg-${color}-50 rounded-lg`}>
        <div className="flex justify-between mb-1">
          <div className={`font-semibold text-sm text-${color}-900`}>{label}</div>
          <button onClick={() => { setNoteCat(cat); setNoteModal(true); }} className={`text-xs text-${color}-600 hover:underline`}>+ Note</button>
        </div>
        <div className={`text-sm text-${color}-800`}>{content}</div>
        {ns.length > 0 && (
          <div className="mt-2">
            <button onClick={() => setExpanded((p: any) => ({ ...p, [cat]: !p[cat] }))} className={`text-xs text-${color}-700 hover:underline flex items-center gap-1`}>
              {ex ? <ChevronDown className="w-3 h-3" /> : <ChevronRight className="w-3 h-3" />} Notes ({ns.length})
            </button>
            {ex && ns.map((n: any) => (
              <div key={n.id} className={`mt-2 bg-white p-2 rounded text-xs border border-${color}-200`}>
                <div className={`font-semibold text-${color}-900`}>{n.name} {!n.verified && '*'}</div>
                <div className={`text-${color}-800`}>{n.text}</div>
                {!n.verified && <div className={`text-${color}-600 italic mt-1`}>* Not verified</div>}
              </div>
            ))}
          </div>
        )}
      </div>
    );
  };

  const filt = library.filter(i => i.title.toLowerCase().includes(search.toLowerCase()) && (activeTab === 'all' || i.type === activeTab));
  const getCol = (s: number) => s >= 7 ? 'text-red-600 bg-red-50' : s >= 4 ? 'text-yellow-600 bg-yellow-50' : 'text-green-600 bg-green-50';
  const getIcon = (t: string) => t === 'movie' ? <Film className="w-4 h-4" /> : t === 'tv' ? <Tv className="w-4 h-4" /> : <Gamepad2 className="w-4 h-4" />;

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="bg-white border-b">
        <div className="max-w-7xl mx-auto px-4 py-6">
          <h1 className="text-4xl font-bold mb-2">Woke Radar AI</h1>
          <p className="text-gray-600 text-lg mb-1">Point-based objective analysis of progressive themes</p>
          <p className="text-sm text-gray-500">Using measurable criteria to help you make informed viewing choices</p>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="space-y-4">
            <div className="bg-white rounded-lg shadow p-4">
              <h3 className="font-semibold mb-3">Analyze</h3>
              <input type="text" placeholder="Title" value={title} onChange={(e) => setTitle(e.target.value)} className="w-full px-3 py-2 border rounded-lg mb-2" />
              <select value={type} onChange={(e) => setType(e.target.value)} className="w-full px-3 py-2 border rounded-lg mb-2">
                <option value="movie">Movie</option>
                <option value="tv">TV</option>
                <option value="game">Game</option>
              </select>
              {type === 'tv' && (
                <select value={season} onChange={(e) => setSeason(e.target.value)} className="w-full px-3 py-2 border rounded-lg mb-2">
                  <option value="all">All Seasons</option>
                  {[1,2,3,4,5,6,7,8,9,10].map(s => <option key={s} value={s.toString()}>Season {s}</option>)}
                </select>
              )}
              <button onClick={() => analyze(title, type)} disabled={!title.trim() || analyzing} className="w-full bg-blue-600 text-white py-2 rounded-lg disabled:bg-gray-400 flex justify-center gap-2">
                {analyzing ? <><Loader2 className="w-4 h-4 animate-spin" />Analyzing...</> : 'Analyze'}
              </button>
              {error && <div className="mt-3 p-3 bg-red-50 rounded-lg text-sm text-red-800">{error}</div>}
            </div>

            <div className="bg-white rounded-lg shadow p-4 relative">
              <Search className="absolute left-7 top-7 text-gray-400 w-5 h-5" />
              <input type="text" placeholder="Search" value={search} onChange={(e) => setSearch(e.target.value)} className="w-full pl-10 pr-4 py-2 border rounded-lg" />
            </div>

            <div className="bg-white rounded-lg shadow p-2 flex gap-1">
              {['all', 'movie', 'tv', 'game'].map(t => (
                <button key={t} onClick={() => setActiveTab(t)} className={`flex-1 py-2 px-3 rounded-lg capitalize ${activeTab === t ? 'bg-blue-600 text-white' : 'text-gray-600'}`}>{t}</button>
              ))}
            </div>

            <div className="bg-white rounded-lg shadow divide-y max-h-96 overflow-y-auto">
              {filt.length === 0 ? (
                <div className="p-8 text-center text-gray-500">
                  <Film className="w-12 h-12 mx-auto mb-3 text-gray-300" />
                  <p>No media found</p>
                </div>
              ) : (
                filt.slice().reverse().map(i => (
                  <button key={i.id} onClick={() => setSelected(i)} className={`w-full p-4 text-left hover:bg-gray-50 ${selected?.id === i.id ? 'bg-blue-50' : ''}`}>
                    <div className="flex justify-between">
                      <div className="flex items-center gap-2">
                        {getIcon(i.type)}
                        <span className="font-medium">{i.title}</span>
                        {i.season && i.season !== 'all' && <span className="text-xs bg-gray-200 px-2 py-1 rounded">S{i.season}</span>}
                      </div>
                      <span className={`px-2 py-1 rounded-full text-sm font-semibold ${getCol(i.score)}`}>{i.score}</span>
                    </div>
                  </button>
                ))
              )}
            </div>
          </div>

          <div className="lg:col-span-2">
            {selected ? (
              <div className="space-y-4">
                <div className="bg-white rounded-lg shadow p-6">
                  <div className="flex justify-between mb-4">
                    <div>
                      <h2 className="text-2xl font-bold">{selected.title}{selected.season && selected.season !== 'all' && ` - S${selected.season}`}</h2>
                    </div>
                    <div className="text-center">
                      {editScore ? (
                        <div>
                          <input type="number" min={0} max={10} step={0.1} value={manual} onChange={(e) => setManual(parseFloat(e.target.value))} className="w-24 px-3 py-2 border rounded-lg text-2xl font-bold" />
                          <div className="flex gap-2 mt-2">
                            <button onClick={() => {
                              const u = library.map(m => m.id === selected.id ? { ...m, score: manual, manuallyEdited: true } : m);
                              setLibrary(u);
                              setSelected({ ...selected, score: manual, manuallyEdited: true });
                              save(u, comments, notes);
                              setEditScore(false);
                            }} className="px-2 py-1 bg-green-600 text-white rounded text-xs">Save</button>
                            <button onClick={() => setEditScore(false)} className="px-2 py-1 bg-gray-600 text-white rounded text-xs">Cancel</button>
                          </div>
                        </div>
                      ) : (
                        <>
                          <div className={`text-4xl font-bold px-4 py-2 rounded-lg ${getCol(selected.score)}`}>{selected.score}{selected.manuallyEdited && '✓'}</div>
                          <div className="text-sm text-gray-500 mt-1">Score</div>
                          <div className="flex gap-2 justify-center mt-1 flex-wrap">
                            <button onClick={() => { setManual(selected.score); setEditScore(true); }} className="text-xs text-green-600 hover:underline">Edit</button>
                            {selected.manuallyEdited && <button onClick={() => {
                              const u = library.map(m => m.id === selected.id ? { ...m, manuallyEdited: false } : m);
                              setLibrary(u);
                              setSelected({ ...selected, manuallyEdited: false });
                              save(u, comments, notes);
                            }} className="text-xs text-orange-600 hover:underline">Reset</button>}
                          </div>
                        </>
                      )}
                    </div>
                  </div>

                  <div className="mb-4 pb-4 border-b flex justify-between flex-wrap gap-2">
                    <div className="flex gap-2 flex-wrap items-center">
                      <span className="text-sm flex items-center gap-1"><Share2 className="w-4 h-4" />Share:</span>
                      <button onClick={() => window.open(`https://twitter.com/intent/tweet?text=${encodeURIComponent(selected.title + ' - ' + selected.score + '/10 on Woke Radar AI')}&url=${encodeURIComponent('https://wokeradarai.com')}`)} className="px-3 py-1 bg-sky-500 text-white rounded text-sm">Twitter</button>
                      <button onClick={async () => { await navigator.clipboard.writeText(window.location.href); setCopied(true); setTimeout(() => setCopied(false), 2000); }} className="px-3 py-1 bg-gray-600 text-white rounded text-sm flex items-center gap-1">
                        {copied ? <><Check className="w-3 h-3" />Copied</> : <><Copy className="w-3 h-3" />Copy</>}
                      </button>
                    </div>
                    <button onClick={refresh} disabled={refreshing} className="px-3 py-1 bg-green-600 text-white rounded text-sm flex items-center gap-1 disabled:bg-gray-400">
                      {refreshing ? <><Loader2 className="w-3 h-3 animate-spin" />Refreshing</> : <><TrendingUp className="w-3 h-3" />Refresh</>}
                    </button>
                  </div>

                  <div className="mb-4">
                    <h3 className="font-semibold mb-2">Summary</h3>
                    <div className="mb-3 p-3 bg-gray-50 rounded-lg text-sm text-gray-600">
                      <strong>Score Scale:</strong> 0-2 (Traditional) | 3-4 (Light) | 5-6 (Moderate) | 7-8 (Strong) | 9-10 (Heavy)
                    </div>
                    <p className="text-gray-700">{selected.summary}</p>
                  </div>

                  {selected.contentBreakdown && (
                    <div>
                      <h4 className="font-semibold mb-3">Content Breakdown</h4>
                      <div className="grid md:grid-cols-2 gap-3">
                        {selected.contentBreakdown.violence && <Box cat="violence" color="red" label="Violence" content={selected.contentBreakdown.violence} />}
                        {selected.contentBreakdown.sexualContent && <Box cat="sexualContent" color="pink" label="Sexual" content={selected.contentBreakdown.sexualContent} />}
                        {selected.contentBreakdown.language && <Box cat="language" color="orange" label="Language" content={selected.contentBreakdown.language} />}
                        {selected.contentBreakdown.matureThemes && <Box cat="matureThemes" color="purple" label="Mature" content={selected.contentBreakdown.matureThemes} />}
                        {selected.contentBreakdown.lgbtqContent && <Box cat="lgbtqContent" color="blue" label="LGBTQ+" content={selected.contentBreakdown.lgbtqContent} />}
                        {selected.contentBreakdown.politicalThemes && <Box cat="politicalThemes" color="indigo" label="Political" content={selected.contentBreakdown.politicalThemes} />}
                        {selected.contentBreakdown.religiousContent && <Box cat="religiousContent" color="amber" label="Religious" content={selected.contentBreakdown.religiousContent} />}
                      </div>
                      {selected.suggestedAge && (
                        <div className="mt-4 p-3 bg-gray-100 rounded-lg">
                          <div className="font-semibold text-sm">Age: {selected.suggestedAge}</div>
                        </div>
                      )}
                    </div>
                  )}
                </div>

                <div className="bg-white rounded-lg shadow p-6">
                  <h3 className="font-semibold mb-4 flex items-center gap-2"><MessageSquare className="w-5 h-5" />Comments ({comments[selected.id]?.length || 0})</h3>
                  <div className="mb-4">
                    <input type="text" placeholder="Name (optional)" value={name} onChange={(e) => setName(e.target.value)} className="w-full px-3 py-2 border rounded-lg mb-2" />
                    <textarea value={newComment} onChange={(e) => setNewComment(e.target.value)} placeholder="Comment" className="w-full px-3 py-2 border rounded-lg resize-none" rows={3} />
                    <button onClick={addComm} disabled={!newComment.trim()} className="mt-2 px-4 py-2 bg-blue-600 text-white rounded-lg disabled:bg-gray-400 flex items-center gap-2"><Send className="w-4 h-4" />Post</button>
                  </div>
                  <div className="space-y-3">
                    {(comments[selected.id] || []).map((c: any) => (
                      <div key={c.id} className="border-l-2 border-blue-600 pl-4 py-2">
                        <div className="font-semibold text-sm">{c.name}</div>
                        <p className="text-gray-700">{c.text}</p>
                        <p className="text-xs text-gray-500 mt-1">{c.time}</p>
                      </div>
                    ))}
                    {(!comments[selected.id] || comments[selected.id].length === 0) && (
                      <p className="text-gray-500 text-center py-4">No comments yet</p>
                    )}
                  </div>
                </div>
              </div>
            ) : (
              <div className="bg-white rounded-lg shadow p-12 text-center text-gray-500">
                <Film className="w-16 h-16 mx-auto mb-4 text-gray-300" />
                <p>Select media</p>
              </div>
            )}
          </div>
        </div>
      </div>

      {noteModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg p-6 max-w-md w-full">
            <h3 className="text-xl font-bold mb-4">Add Community Note</h3>
            <input type="text" value={noteName} onChange={(e) => setNoteName(e.target.value)} placeholder="Your name" className="w-full px-3 py-2 border rounded-lg mb-3" />
            <textarea value={noteText} onChange={(e) => setNoteText(e.target.value)} placeholder="Note" className="w-full px-3 py-2 border rounded-lg resize-none mb-4" rows={5} />
            <div className="flex gap-2 justify-end">
              <button onClick={() => { setNoteModal(false); setNoteText(''); setNoteName(''); }} className="px-4 py-2 bg-gray-600 text-white rounded-lg">Cancel</button>
              <button onClick={submitNote} disabled={!noteText.trim() || !noteName.trim() || verifying} className="px-4 py-2 bg-green-600 text-white rounded-lg disabled:bg-gray-400 flex items-center gap-2">
                {verifying ? <><Loader2 className="w-4 h-4 animate-spin" />Verifying</> : 'Submit'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
