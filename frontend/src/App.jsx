/* Student Projects MVP frontend (single-file App) */
import React, { useEffect, useState } from 'react';

// small utility helpers
const uid = () => Math.random().toString(36).slice(2, 9);
const now = () => new Date().toISOString();

// localStorage keys
const LS = {
  USERS: 'sp_users',
  SESS: 'sp_session',
  PROJECTS: 'sp_projects'
};

// bootstrap demo data
function seedIfEmpty() {
  if (!localStorage.getItem(LS.USERS)) {
    const users = [
      { id: 'u1', name: 'Alice Kumar', email: 'alice@example.com', year: 4, course: 'CS', university: 'IIT Demo', skills: ['ML','Python'], bio: 'Senior working on ML.' },
      { id: 'u2', name: 'Rohit Singh', email: 'rohit@example.com', year: 2, course: 'Bioinformatics', university: 'State Uni', skills: ['R','BioPython'], bio: 'Interested in genomics.' }
    ];
    localStorage.setItem(LS.USERS, JSON.stringify(users));
  }
  if (!localStorage.getItem(LS.PROJECTS)) {
    const projects = [
      { id: 'p1', title: 'Leaf Disease Classifier', description: 'CNN to classify leaf disease from images.', tags: ['ML','Computer Vision','Agriculture'], ownerId: 'u1', files: [], status: 'completed', createdAt: now(), comments: [{id:uid(), userId:'u2', text:'Nice work! Can you share dataset?', createdAt: now()}] }
    ];
    localStorage.setItem(LS.PROJECTS, JSON.stringify(projects));
  }
}
seedIfEmpty();

function readLS(key) { const v = localStorage.getItem(key); return v ? JSON.parse(v) : null; }
function writeLS(key, val) { localStorage.setItem(key, JSON.stringify(val)); }

export default function App() {
  const [user, setUser] = useState(() => readLS(LS.SESS));
  const [users, setUsers] = useState(() => readLS(LS.USERS) || []);
  const [projects, setProjects] = useState(() => readLS(LS.PROJECTS) || []);
  const [route, setRoute] = useState('home'); // home, login, signup, profile, newproject, project:P_ID
  const [query, setQuery] = useState('');
  const [tagFilter, setTagFilter] = useState('');
  const [selectedProject, setSelectedProject] = useState(null);

  useEffect(() => writeLS(LS.USERS, users), [users]);
  useEffect(() => writeLS(LS.PROJECTS, projects), [projects]);
  useEffect(() => writeLS(LS.SESS, user), [user]);

  useEffect(() => {
    if (route.startsWith('project:')) {
      const pid = route.split(':')[1];
      const p = projects.find(x => x.id === pid);
      setSelectedProject(p || null);
    } else setSelectedProject(null);
  }, [route, projects]);

  // Auth functions (prototype)
  function signup({name, email, course, year}){
    if (users.find(u=>u.email===email)) { alert('Email already exists'); return; }
    const newU = { id: uid(), name, email, course, year: Number(year), university:'', skills:[], bio:'' };
    setUsers(prev=>[...prev, newU]);
    setUser(newU);
    setRoute('home');
  }
  function login({email}){
    const u = users.find(x=>x.email===email);
    if (!u) { alert('User not found — try signing up'); return; }
    setUser(u); setRoute('home');
  }
  function logout(){ setUser(null); setRoute('login'); }

  // Profile update
  function updateProfile(updated){
    setUsers(prev=>prev.map(u=>u.id===updated.id?updated:u));
    if (user && user.id===updated.id) setUser(updated);
  }

  // Project create
  async function createProject({title, description, tags, files, status}){
    const fileObjs = await Promise.all(files.map(f => fileToDataURL(f)));
    const p = { id: uid(), title, description, tags: tags.split(',').map(t=>t.trim()).filter(Boolean), ownerId: user.id, files: fileObjs, status, createdAt: now(), comments: [] };
    setProjects(prev=>[p,...prev]);
    setRoute(`project:${p.id}`);
  }

  // comment
  function addComment(projectId, text){
    if (!user) { alert('Login to comment'); return; }
    const c = { id: uid(), userId: user.id, text, createdAt: now() };
    setProjects(prev=>prev.map(p=>p.id===projectId ? {...p, comments:[...p.comments, c]} : p));
  }

  // search & filter
  const filtered = projects.filter(p=>{
    const q = query.toLowerCase();
    const matchQ = q ? (p.title.toLowerCase().includes(q) || p.description.toLowerCase().includes(q) || p.tags.join(' ').toLowerCase().includes(q)) : true;
    const matchTag = tagFilter ? p.tags.includes(tagFilter) : true;
    return matchQ && matchTag;
  });

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <div className="max-w-5xl mx-auto">
        <Header user={user} onRoute={setRoute} onLogout={logout} />

        <main className="mt-6 grid grid-cols-1 md:grid-cols-3 gap-6">
          <section className="md:col-span-2 bg-white p-4 rounded-xl shadow">
            {route==='home' && (
              <>
                <SearchBar query={query} setQuery={setQuery} setTagFilter={setTagFilter} />
                <div className="mt-4">
                  <h3 className="text-lg font-semibold">Projects</h3>
                  <ProjectList projects={filtered} onOpen={(id)=>setRoute(`project:${id}`)} users={users} />
                </div>
              </>
            )}

            {route==='login' && <AuthLogin onLogin={login} onToSignup={()=>setRoute('signup')} />}
            {route==='signup' && <AuthSignup onSignup={signup} onToLogin={()=>setRoute('login')} />}
            {route==='profile' && user && <ProfileEditor user={user} onSave={updateProfile} />}
            {route==='newproject' && user && <NewProjectForm onCreate={createProject} />}
            {route.startsWith('project:') && selectedProject && <ProjectDetails project={selectedProject} users={users} onComment={addComment} currentUser={user} />}

            {!user && route==='home' && (
              <div className="mt-6 p-4 bg-yellow-50 border-l-4 border-yellow-300">You are not logged in — sign up or log in to create projects and comment.</div>
            )}
          </section>

          <aside className="bg-white p-4 rounded-xl shadow">
            <ProfileCard user={user} onEdit={()=>setRoute('profile')} onNewProject={()=>setRoute('newproject')} />
            <div className="mt-6">
              <h4 className="font-semibold">Tags</h4>
              <div className="mt-2 flex flex-wrap gap-2">
                {Array.from(new Set(projects.flatMap(p=>p.tags))).map(t=>(
                  <button key={t} onClick={()=>setTagFilter(t)} className="px-2 py-1 rounded bg-gray-100">{t}</button>
                ))}
                <button onClick={()=>setTagFilter('')} className="px-2 py-1 rounded bg-gray-50 text-sm">Clear</button>
              </div>
            </div>
          </aside>
        </main>
      </div>
    </div>
  );
}

function Header({user, onRoute, onLogout}){
  return (
    <header className="flex items-center justify-between">
      <div>
        <h1 className="text-2xl font-bold">StudentProjects</h1>
        <p className="text-sm text-gray-500">Publish projects, find seniors, and collaborate.</p>
      </div>
      <nav className="flex items-center gap-4">
        <button className="text-sm" onClick={()=>onRoute('home')}>Home</button>
        <button className="text-sm" onClick={()=>onRoute('home')}>Explore</button>
        {user ? (
          <>
            <span className="text-sm text-gray-600">Hi, {user.name.split(' ')[0]}</span>
            <button className="px-3 py-1 bg-indigo-600 text-white rounded" onClick={()=>onRoute('profile')}>Profile</button>
            <button className="px-3 py-1 bg-red-50 text-red-600 rounded" onClick={onLogout}>Logout</button>
          </>
        ) : (
          <>
            <button className="px-3 py-1 bg-green-600 text-white rounded" onClick={()=>onRoute('signup')}>Sign up</button>
            <button className="px-3 py-1 border rounded" onClick={()=>onRoute('login')}>Log in</button>
          </>
        )}
      </nav>
    </header>
  );
}

function SearchBar({query, setQuery, setTagFilter}){
  return (
    <div className="flex gap-2">
      <input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search projects, tags, descriptions..." className="flex-1 p-2 border rounded" />
      <select onChange={e=>setTagFilter(e.target.value)} className="p-2 border rounded">
        <option value="">All tags</option>
      </select>
    </div>
  );
}

function ProjectList({projects, onOpen, users}){
  if (!projects.length) return <div className="p-4 text-gray-500">No projects found.</div>;
  return (
    <div className="mt-3 space-y-3">
      {projects.map(p=> (
        <div key={p.id} className="p-3 border rounded hover:shadow-sm cursor-pointer" onClick={()=>onOpen(p.id)}>
          <div className="flex justify-between">
            <h4 className="font-semibold">{p.title}</h4>
            <span className="text-sm text-gray-500">{p.status}</span>
          </div>
          <p className="text-sm text-gray-600 mt-1">{p.description.slice(0,200)}{p.description.length>200?'...':''}</p>
          <div className="mt-2 text-xs text-gray-500">By: {users.find(u=>u.id===p.ownerId)?.name || 'Unknown'}</div>
          <div className="mt-2 flex gap-2">{p.tags.map(t=> <span key={t} className="text-xs bg-gray-100 px-2 py-1 rounded">{t}</span>)}</div>
        </div>
      ))}
    </div>
  );
}

function ProfileCard({user, onEdit, onNewProject}){
  if (!user) return (
    <div className="p-3 text-center">
      <div className="text-gray-600">Not signed in</div>
      <div className="mt-3">
        <button onClick={onNewProject} className="px-3 py-1 rounded bg-indigo-600 text-white">Create Project</button>
      </div>
    </div>
  );
  return (
    <div>
      <div className="flex items-center gap-3">
        <div className="w-12 h-12 rounded-full bg-indigo-200 flex items-center justify-center">{user.name[0]}</div>
        <div>
          <div className="font-semibold">{user.name}</div>
          <div className="text-sm text-gray-500">{user.course} — Year {user.year}</div>
        </div>
      </div>
      <p className="mt-3 text-sm text-gray-600">{user.bio || 'No bio yet.'}</p>
      <div className="mt-3 flex gap-2">
        <button onClick={onEdit} className="px-3 py-1 border rounded">Edit</button>
        <button onClick={onNewProject} className="px-3 py-1 bg-green-600 text-white rounded">New Project</button>
      </div>
    </div>
  );
}

function AuthSignup({onSignup, onToLogin}){
  const [form, setForm] = useState({name:'', email:'', course:'', year:1});
  return (
    <div className="p-4">
      <h3 className="font-semibold">Create account</h3>
      <div className="mt-3 space-y-2">
        <input placeholder="Full name" value={form.name} onChange={e=>setForm({...form, name:e.target.value})} className="w-full p-2 border rounded" />
        <input placeholder="Email" value={form.email} onChange={e=>setForm({...form, email:e.target.value})} className="w-full p-2 border rounded" />
        <input placeholder="Course" value={form.course} onChange={e=>setForm({...form, course:e.target.value})} className="w-full p-2 border rounded" />
        <input type="number" placeholder="Year" value={form.year} onChange={e=>setForm({...form, year:e.target.value})} className="w-full p-2 border rounded" />
        <div className="flex gap-2">
          <button onClick={()=>onSignup(form)} className="px-3 py-1 bg-indigo-600 text-white rounded">Sign up</button>
          <button onClick={onToLogin} className="px-3 py-1 border rounded">Have an account?</button>
        </div>
      </div>
    </div>
  );
}

function AuthLogin({onLogin, onToSignup}){
  const [email, setEmail] = useState('');
  return (
    <div className="p-4">
      <h3 className="font-semibold">Log in</h3>
      <div className="mt-3">
        <input placeholder="Email" value={email} onChange={e=>setEmail(e.target.value)} className="w-full p-2 border rounded" />
        <div className="mt-3 flex gap-2">
          <button onClick={()=>onLogin({email})} className="px-3 py-1 bg-indigo-600 text-white rounded">Log in</button>
          <button onClick={onToSignup} className="px-3 py-1 border rounded">Sign up</button>
        </div>
      </div>
    </div>
  );
}

function ProfileEditor({user, onSave}){
  const [form, setForm] = useState(user);
  return (
    <div className="p-4">
      <h3 className="font-semibold">Edit Profile</h3>
      <div className="mt-3 space-y-2">
        <input value={form.name} onChange={e=>setForm({...form, name:e.target.value})} className="w-full p-2 border rounded" />
        <input value={form.university} onChange={e=>setForm({...form, university:e.target.value})} className="w-full p-2 border rounded" placeholder="University" />
        <input value={form.course} onChange={e=>setForm({...form, course:e.target.value})} className="w-full p-2 border rounded" />
        <input value={form.year} onChange={e=>setForm({...form, year:e.target.value})} className="w-full p-2 border rounded" />
        <input value={form.skills?.join(', ')} onChange={e=>setForm({...form, skills: e.target.value.split(',').map(s=>s.trim()).filter(Boolean)})} className="w-full p-2 border rounded" placeholder="skills, comma separated" />
        <textarea value={form.bio} onChange={e=>setForm({...form, bio:e.target.value})} className="w-full p-2 border rounded" placeholder="Short bio" />
        <div className="flex gap-2">
          <button onClick={()=>onSave(form)} className="px-3 py-1 bg-indigo-600 text-white rounded">Save</button>
        </div>
      </div>
    </div>
  );
}

function NewProjectForm({onCreate}){
  const [title, setTitle] = useState('');
  const [desc, setDesc] = useState('');
  const [tags, setTags] = useState('');
  const [status, setStatus] = useState('ongoing');
  const [files, setFiles] = useState([]);

  function handleFiles(e){ setFiles(Array.from(e.target.files)); }
  return (
    <div className="p-4">
      <h3 className="font-semibold">Create Project</h3>
      <div className="mt-3 space-y-2">
        <input value={title} onChange={e=>setTitle(e.target.value)} placeholder="Project title" className="w-full p-2 border rounded" />
        <textarea value={desc} onChange={e=>setDesc(e.target.value)} placeholder="Short description" className="w-full p-2 border rounded" />
        <input value={tags} onChange={e=>setTags(e.target.value)} placeholder="tags (comma separated)" className="w-full p-2 border rounded" />
        <div>
          <label className="text-sm">Files (images, pdf)</label>
          <input type="file" multiple onChange={handleFiles} className="w-full mt-1" />
        </div>
        <div className="flex gap-2 items-center">
          <select value={status} onChange={e=>setStatus(e.target.value)} className="p-2 border rounded">
            <option value="ongoing">Ongoing</option>
            <option value="completed">Completed</option>
          </select>
          <button onClick={()=>onCreate({title, description:desc, tags, files, status})} className="px-3 py-1 bg-green-600 text-white rounded">Create</button>
        </div>
      </div>
    </div>
  );
}

function ProjectDetails({project, users, onComment, currentUser}){
  const owner = users.find(u=>u.id===project.ownerId);
  const [text, setText] = useState('');
  return (
    <div className="p-4">
      <h3 className="font-semibold text-xl">{project.title}</h3>
      <div className="text-sm text-gray-500">By {owner?.name || 'Unknown'} • {new Date(project.createdAt).toLocaleDateString()}</div>
      <p className="mt-3 text-gray-700">{project.description}</p>
      <div className="mt-3 flex gap-2">{project.tags.map(t=> <span key={t} className="text-xs bg-gray-100 px-2 py-1 rounded">{t}</span>)}</div>

      <div className="mt-4">
        <h4 className="font-semibold">Files</h4>
        <div className="mt-2 grid grid-cols-2 gap-2">
          {project.files.map((f, i)=> (
            <div key={i} className="p-2 border rounded">
              {f.type && f.type.startsWith('image') ? <img src={f.url} alt="upload" className="max-h-36 w-full object-contain" /> : <a href={f.url} target="_blank">Download file</a>}
            </div>
          ))}
        </div>
      </div>

      <div className="mt-6">
        <h4 className="font-semibold">Q & A</h4>
        <div className="mt-2 space-y-3">
          {project.comments.map(c=> (
            <div key={c.id} className="p-2 border rounded">
              <div className="text-sm font-semibold">{users.find(u=>u.id===c.userId)?.name || 'Someone'}</div>
              <div className="text-sm text-gray-700">{c.text}</div>
              <div className="text-xs text-gray-400">{new Date(c.createdAt).toLocaleString()}</div>
            </div>
          ))}
        </div>
        <div className="mt-3">
          <textarea value={text} onChange={e=>setText(e.target.value)} className="w-full p-2 border rounded" placeholder="Ask a question or comment..." />
          <div className="mt-2 flex gap-2">
            <button onClick={()=>{
              onComment(project.id, text); setText('');
            }} className="px-3 py-1 bg-indigo-600 text-white rounded">Post</button>
          </div>
        </div>
      </div>
    </div>
  );
}

// helper: convert File to data URL and keep type
function fileToDataURL(file){
  return new Promise((res,rej)=>{
    const reader = new FileReader();
    reader.onload = ()=> res({name:file.name, url:reader.result, type:file.type});
    reader.onerror = rej;
    reader.readAsDataURL(file);
  });
}
