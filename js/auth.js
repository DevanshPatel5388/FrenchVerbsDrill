/** @file Sign-in gate. The practice screens start only after a user signs in. */
import { initializeApp } from "https://www.gstatic.com/firebasejs/13.5.1/firebase-app.js";
import {
  getAuth, onAuthStateChanged, createUserWithEmailAndPassword, signInWithEmailAndPassword,
  signInWithPopup, GoogleAuthProvider, updateProfile, sendPasswordResetEmail, signOut
} from "https://www.gstatic.com/firebasejs/13.5.1/firebase-auth.js";
import {
  getFirestore, collection, doc, setDoc, query, orderBy, limit, onSnapshot
} from "https://www.gstatic.com/firebasejs/13.5.1/firebase-firestore.js";
import { firebaseConfig } from "./firebase-config.js";

const box = document.querySelector("#app");

/** Friendly text for the Firebase error codes a user can hit. */
const MESSAGES = {
  "auth/email-already-in-use": "That email already has an account. Sign in instead.",
  "auth/invalid-email": "That email address does not look right.",
  "auth/weak-password": "Use a password with at least 6 characters.",
  "auth/invalid-credential": "Wrong email or password.",
  "auth/wrong-password": "Wrong email or password.",
  "auth/user-not-found": "Wrong email or password.",
  "auth/too-many-requests": "Too many tries. Wait a few minutes.",
  "auth/popup-blocked": "Your browser blocked the Google window. Allow pop-ups and try again.",
  "auth/popup-closed-by-user": "The Google window was closed before sign-in finished.",
  "auth/unauthorized-domain": "This web address is not in Firebase's authorized domains yet.",
  "auth/operation-not-allowed": "This sign-in method is not enabled in Firebase yet.",
  "auth/network-request-failed": "No connection to the sign-in service. Check your internet."
};

let signUp = false;
let useEmail = false;
let startedFor = null;

/** Google refuses sign-in inside the browsers built into chat and social apps. */
const inApp = /FBAN|FBAV|Instagram|Snapchat|Line\/|MicroMessenger|LinkedInApp|; wv\)/.test(navigator.userAgent);

/** @brief Draw the sign-in screen: one Google button, with email tucked behind a link. */
function showForm(auth) {
  box.innerHTML = `<div class="auth"><h1>Verbes 🇫🇷</h1><p class="mut">Practise French verbs and keep your progress.</p>
  <div class="box">
    ${inApp ? `<p class="msg no">To use Google, open this page in <b>Chrome</b> or <b>Safari</b>: tap the menu (⋮ or …) and choose “Open in browser”.</p>` : ""}
    <button class="btn pri wide google" id="google" type="button">Continue with Google</button>
    <p class="mut small">One tap. No new password. First time? This also creates your account.</p>
    ${useEmail ? `
    <div class="row"><button class="chip ${signUp ? "" : "on"}" id="tabIn" type="button">Sign in</button><button class="chip ${signUp ? "on" : ""}" id="tabUp" type="button">Create account</button></div>
    <form id="form">
      ${signUp ? `<label class="field">Name<input name="name" autocomplete="name" maxlength="40" required></label>` : ""}
      <label class="field">Email<input name="email" type="email" autocomplete="email" required></label>
      <label class="field">Password<input name="password" type="password" autocomplete="${signUp ? "new-password" : "current-password"}" ${signUp ? 'minlength="6"' : ""} required></label>
      ${signUp ? `<label class="field">Confirm password<input name="confirm" type="password" autocomplete="new-password" required></label>` : ""}
      <button class="btn wide">${signUp ? "Create account" : "Sign in"}</button>
    </form>
    ${signUp ? "" : `<p><button class="link" id="forgot" type="button">Forgot password?</button></p>`}`
    : `<p class="small"><button class="link" id="email" type="button">No Google account? Use email</button></p>`}
    <p class="bad" id="msg" role="alert"></p>
  </div></div>`;
  const $ = s => box.querySelector(s);
  if (!auth) { // Firebase not connected yet: show the screen, with sign-in switched off.
    box.querySelectorAll("button").forEach(b => { b.disabled = true; });
    $("#msg").textContent = "Sign-in is being set up. Please check back soon.";
    return;
  }
  const say = text => { if ($("#msg")) $("#msg").textContent = text; };
  const fail = e => say(MESSAGES[e.code] || "Something went wrong (" + (e.code || e.message) + ").");
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: "select_account" });
  $("#google").onclick = () => { say(""); signInWithPopup(auth, provider).catch(fail); };
  if ($("#email")) $("#email").onclick = () => { useEmail = true; showForm(auth); };
  if (!$("#form")) return;
  $("#tabIn").onclick = () => { signUp = false; showForm(auth); };
  $("#tabUp").onclick = () => { signUp = true; showForm(auth); };
  if ($("#forgot")) $("#forgot").onclick = () => {
    const email = $("[name=email]").value.trim();
    if (!email) return say("Type your email first.");
    sendPasswordResetEmail(auth, email).then(() => say("If that account exists, a reset link is on its way.")).catch(fail);
  };
  $("#form").onsubmit = async event => {
    event.preventDefault();
    const data = new FormData(event.target);
    const email = data.get("email").trim(), password = data.get("password");
    if (signUp && password !== data.get("confirm")) return say("The two passwords do not match.");
    say("");
    try {
      if (!signUp) return void await signInWithEmailAndPassword(auth, email, password);
      const name = data.get("name").trim();
      const { user } = await createUserWithEmailAndPassword(auth, email, password);
      await updateProfile(user, { displayName: name });
      if (startedFor === user.uid) { window.currentProfile.displayName = name; window.redrawApp(); }
    } catch (e) { fail(e); }
  };
}

/** @brief Bundle what the app needs to know about, and do for, the signed-in user. */
function account(auth, db, user) {
  const tests = collection(db, "users", user.uid, "tests");
  window.currentProfile = {
    uid: user.uid, email: user.email, displayName: user.displayName,
    providers: user.providerData.map(p => p.providerId),
    created: user.metadata.creationTime, lastSignIn: user.metadata.lastSignInTime
  };
  return {
    user: window.currentProfile,
    tests: {
      doc: id => ({ set: body => setDoc(doc(tests, id), body) }),
      watch: (next, error) => onSnapshot(query(tests, orderBy("at", "desc"), limit(1000)), { includeMetadataChanges: true }, next, error)
    },
    rename: name => updateProfile(user, { displayName: name }),
    resetPassword: () => sendPasswordResetEmail(auth, user.email),
    signOut: () => signOut(auth)
  };
}

if (firebaseConfig.apiKey.startsWith("PASTE")) {
  showForm(null);
} else {
  const app = initializeApp(firebaseConfig);
  const auth = getAuth(app);
  const db = getFirestore(app);
  onAuthStateChanged(auth, user => {
    // Signed out, or a different user: reload so nothing from the last user stays in memory.
    if (startedFor && (!user || user.uid !== startedFor)) return location.reload();
    if (!user) return showForm(auth);
    if (startedFor) return;
    startedFor = user.uid;
    window.startApp(account(auth, db, user));
  });
}
