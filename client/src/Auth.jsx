import { useState } from "react";
import { login, register, saveSession } from "./api";


export default function Auth({onAuth}){
    const [mode,setMode] = useState("login");
    const [form,setForm] = useState({name:"",email:"",password:""});
    const [error,setError]=useState("");
    const [loading,setLoading]=useState(false);

    const update =(k)=>(e)=>setForm({...form,[k]:e.target.value}) ;
    
    async function submit(e) {
        e.preventDefault();
        setError("");
        setLoading(true);
        try {
            const session = mode === 'login' ? await login(form):await register(form);
            saveSession(session);
            onAuth(session.user);
        } catch (error) {
            setError(error.mrssage);
        }finally{
            setLoading(false);
        }
    }
  return (
    <div className="shell">
      <header className="top">
        <h1>Coldwrite</h1>
        <p>Log in to write and keep your own emails.</p>
      </header>
      <form className="panel auth" onSubmit={submit}>
        <h2>{mode === "login" ? "Log in" : "Create account"}</h2>
        {mode === "register" && (
          <label>
            Name
            <input required value={form.name} onChange={update("name")} />
          </label>
        )}
        <label>
          Email
          <input type="email" required value={form.email} onChange={update("email")} />
        </label>
        <label>
          Password
          <input type="password" required minLength={8} value={form.password} onChange={update("password")} />
        </label>
        <button className="primary" disabled={loading}>
          {loading ? "Please wait…" : mode === "login" ? "Log in" : "Sign up"}
        </button>
        {error && <p className="error" role="alert">{error}</p>}
        <button
          type="button"
          className="ghost"
          onClick={() => { setMode(mode === "login" ? "register" : "login"); setError(""); }}
        >
          {mode === "login" ? "New here? Create an account" : "Have an account? Log in"}
        </button>
      </form>
    </div>
  );
}