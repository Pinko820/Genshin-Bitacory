/* Ciclo de vida de Firebase Auth desacoplado del servicio de nube. */

export function createAuthController({ authApi, auth, onUser, onAuthError }) {
  const ready = () => Boolean(authApi && auth);
  const notReady = () => Promise.resolve();

  function listen() {
    if (!ready()) return;
    authApi.onAuthStateChanged(auth, onUser, onAuthError);
  }

  function signIn(email, password) {
    return ready() ? authApi.signInWithEmailAndPassword(auth, email, password) : notReady();
  }

  function register(email, password) {
    return ready() ? authApi.createUserWithEmailAndPassword(auth, email, password) : notReady();
  }

  async function signInWithGoogle() {
    if (!ready()) return;
    try {
      await authApi.signInWithPopup(auth, new authApi.GoogleAuthProvider());
    } catch (err) {
      if (err.code === 'auth/popup-blocked' || err.code === 'auth/operation-not-supported-in-this-environment') {
        return authApi.signInWithRedirect(auth, new authApi.GoogleAuthProvider());
      }
      throw err;
    }
  }

  function resetPassword(email) {
    return ready() ? authApi.sendPasswordResetEmail(auth, email) : notReady();
  }

  function signOut() {
    return ready() ? authApi.signOut(auth) : notReady();
  }

  return { listen, signIn, register, signInWithGoogle, resetPassword, signOut };
}
