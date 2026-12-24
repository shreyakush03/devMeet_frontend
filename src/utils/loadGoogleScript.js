const SCRIPT_URL = "https://accounts.google.com/gsi/client";

let loading = null; // shared, so the script is only added once

export const loadGoogleScript = () => {
    loading ??= new Promise((resolve, reject) => {
        const script = document.createElement("script");
        const fail = () => {
            loading = null; // let the next call try again
            script.remove();
            reject(new Error("Could not load Google sign-in"));
        };
        script.src = SCRIPT_URL;
        script.async = true;
        script.onload = () => window.google?.accounts?.id ? resolve(window.google.accounts.id) : fail();
        script.onerror = fail;
        document.head.appendChild(script);
    });
    return loading;
};
