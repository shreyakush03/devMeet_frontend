import { useCallback, useRef, useState } from 'react'
import axios from 'axios'
import { useDispatch, useStore } from 'react-redux'
import { BASE_URL } from '../utils/baseurl'
import { getErrorMessage } from '../utils/getErrorMessage'
import { getSessionEndCount } from '../utils/clearSession'
import { addUser } from '../utils/userSlice'
import { countPhotoChange, PHOTO_TYPES, preparePhoto } from '../utils/photo'
import Avatar from './Avatar'
import Modal from './Modal'

const PhotoDialog = ({ blob, onUse, onClose }) => {
  const dialogRef = useRef(null)
  // the object URL lives exactly as long as the image
  const preview = useCallback((img) => {
    const url = URL.createObjectURL(blob);
    img.src = url;
    return () => URL.revokeObjectURL(url);
  }, [blob]);

  return (
    <Modal title="Use this photo?" onClose={onClose} dialogRef={dialogRef}>
      <img ref={preview} alt="Preview of your new photo" className="w-full max-w-64 aspect-square mx-auto rounded-box" />
      <div className="modal-action flex-wrap">
        <button type="button" className="btn" onClick={() => dialogRef.current.close()}>Cancel</button>
        <button
          type="button"
          className="btn btn-primary"
          onClick={() => {
            dialogRef.current.close();
            onUse(blob);
          }}>
          Use photo
        </button>
      </div>
    </Modal>
  )
}

// saves on its own, apart from the profile form around it
const PhotoControl = ({ user, onStart, onDone }) => {
  const dispatch = useDispatch();
  const store = useStore();
  const [picked, setPicked] = useState(null) // the cropped photo waiting for a yes
  const [working, setWorking] = useState("") // what is going on, shown on its button
  const [error, setError] = useState("")
  const busy = useRef(false)
  const input = useRef(null)
  const pickButton = useRef(null)
  const removeButton = useRef(null)

  const run = async (label, task) => {
    if (busy.current) return;
    busy.current = true;
    setWorking(label);
    setError("");
    onStart();
    const sessionEnds = getSessionEndCount();
    const ended = () => sessionEnds !== getSessionEndCount();
    try {
      await task(ended);
    } catch (err) {
      if (!ended()) setError(getErrorMessage(err));
    } finally {
      busy.current = false;
      setWorking("");
    }
  }

  // only the photo is taken over: the rest of the answer may be older than a save made meanwhile
  const applyPhoto = (res, message) => {
    countPhotoChange();
    dispatch(addUser({ ...store.getState().user, photoUrl: res.data.user.photoUrl ?? "" }));
    onDone(message);
  }

  const handlePick = (e) => {
    const file = e.target.files[0];
    e.target.value = ""; // so that the same file can be picked again
    if (!file) return;
    run("read", async (ended) => {
      const blob = await preparePhoto(file);
      if (!ended()) setPicked(blob);
    });
  }

  const upload = (blob) => run("upload", async (ended) => {
    const res = await axios.put(BASE_URL + "/profile/photo", blob,
      { withCredentials: true, timeout: 60000, headers: { "Content-Type": blob.type } });
    if (!ended()) applyPhoto(res, "Photo updated");
  });

  const remove = () => run("remove", async (ended) => {
    const res = await axios.delete(BASE_URL + "/profile/photo", { withCredentials: true, timeout: 30000 });
    if (ended()) return;
    // the button is about to disappear
    if (document.activeElement === removeButton.current) pickButton.current?.focus();
    applyPhoto(res, "Photo removed");
  });

  const pickLabel = user.photoUrl ? "Change photo" : "Upload photo"

  return (
    <fieldset className="fieldset">
      <legend className="fieldset-legend">Photo</legend>
      <div className="flex flex-wrap items-center gap-3">
        <Avatar user={user} className="w-20 h-20 text-2xl" />
        <div className="flex flex-wrap gap-2">
          {/* aria-disabled, because a disabled button would lose keyboard focus */}
          <button
            ref={pickButton}
            type="button"
            className="btn btn-sm"
            aria-disabled={Boolean(working)}
            onClick={() => { if (!busy.current) input.current.click(); }}>
            {working === "upload" ? "Uploading..." : working === "read" ? "Reading..." : pickLabel}
          </button>
          {user.photoUrl && (
            <button ref={removeButton} type="button" className="btn btn-sm btn-ghost" aria-disabled={Boolean(working)} onClick={remove}>
              {working === "remove" ? "Removing..." : "Remove photo"}
            </button>
          )}
        </div>
      </div>
      <input ref={input} type="file" accept={PHOTO_TYPES.join(",")} className="hidden" onChange={handlePick} />
      <p role="status" className="sr-only">{working === "upload" ? "Uploading..." : ""}</p>
      {error && <p role="alert" className="label whitespace-normal break-words text-error">{error}</p>}
      {picked && (
        <PhotoDialog
          blob={picked}
          onUse={upload}
          onClose={() => {
            setPicked(null);
            pickButton.current?.focus();
          }} />
      )}
    </fieldset>
  )
}

export default PhotoControl
