(() => {
  const $ = id => document.getElementById(id);
  const element = (tag, text) => {
    const node = document.createElement(tag);
    if (text) node.textContent = text;
    return node;
  };
  function feedback(node, text, error = false) {
    node.textContent = text;
    node.classList.toggle("media-error", error);
  }
  function button(text, handler, variant = "light") {
    const node = element("button", text);
    node.type = "button";
    node.className = "btn btn-" + variant;
    node.dataset.portalAction = text.toLowerCase();
    node.addEventListener("click", async event => {
      const result = handler(event);
      if (!result?.then) return;
      node.disabled = true;
      node.textContent = "Processing...";
      try {
        if (await result === true) parent.showAdminSuccess?.("Action completed successfully.");
      }
      finally { node.disabled = false; node.textContent = text; }
    });
    return node;
  }
  function link(text, url) {
    const node = element("a", text);
    node.href = url;
    node.rel = "noopener noreferrer";
    node.target = "_blank";
    return node;
  }
  function field(form, label, name, type, options = []) {
    const container = element("label");
    container.append(label);
    const input = element(type === "select" ? "select" : type === "textarea" ? "textarea" : "input");
    if (input.tagName === "INPUT") input.type = type;
    input.name = name;
    for (const [value, title] of options) input.add(new Option(title, value));
    container.append(input);
    form.append(container);
    return input;
  }
  const styles = element("style", "[hidden]{display:none!important} #cloud dt{font-weight:700} #cloud dd{margin:0 0 .5rem} #cloud form.card{margin:1rem 0} #cloud button{margin:.15rem}");
  styles.textContent += ".media-error{color:#a92328!important}.media-status-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,170px),1fr));gap:12px}.media-status-card{text-align:center;border:1px solid #bfd6ca;border-radius:10px}.media-status-card dt,.media-status-pill{display:block;padding:10px}.media-status-pill{position:relative;background:#fce4e4;color:#8e2424;font-weight:700}.media-status-pill.connected{background:#d7f0df;color:#105a38}.media-status-pill:is(:hover,:focus) #cloud .media-job-details ul{max-height:15rem;overflow:auto}#cloud .media-operation{margin-block:1rem}";
  styles.textContent += ".media-status-card dd{margin:0}#cloud button.btn{margin:0}";
  styles.textContent += ".media-status-card dd{position:relative;margin:0}.media-status-pill{width:100%;min-height:44px;border:0;cursor:pointer}.media-status-pill:not(.connected){background:#fce4e4;color:#8e2424}.media-status-pill.connected{background:#d7f0df;color:#105a38}.media-status-card:focus-within,.media-status-card:hover{position:relative;z-index:3}.media-status-detail{position:absolute;inset:100% 0 auto;z-index:4;margin:0;padding:12px;border:1px solid #779786;border-radius:8px;background:#fff;color:#173a32;box-shadow:0 6px 16px #10251b33;text-align:left;overflow-wrap:anywhere}.media-status-detail p{margin:0}.media-status-detail a{display:block;margin-top:8px;text-decoration:underline}";
  document.head.append(styles);
  styles.textContent += ".media-status-card{background:#f1f7f3}.media-status-card h3{margin:0;padding:10px}.media-status-pill{border-radius:0 0 9px 9px}.media-card-header{display:flex;align-items:center;flex-wrap:wrap;gap:12px}.media-card-header h3{margin:0}";
  styles.textContent += `
    #dashboard .dashboard-group {
      margin-block: 16px;
      padding: 14px;
      background: #fff;
      border: 1px solid #8fada0;
      border-radius: 12px;
    }
    #dashboard .dashboard-group > h3 { margin: 0 0 12px; color: #104d3b; }
    #dashboard #stats .stat { background: #e5f0ea; border-color: #9cbaac; }
    #dashboard #accountList { grid-template-columns: repeat(6, minmax(0, 1fr)); gap: 8px; }
    #dashboard .media-status-card {
      display: grid;
      grid-template-rows: 1fr auto;
      min-width: 0;
      position: relative;
      background: #edf4ef;
      border-color: #a1bcae;
    }
    #dashboard .media-status-card h3 { display: grid; align-content: center; font-size: .9rem; overflow-wrap: anywhere; }
    #dashboard .media-status-pill { padding-inline: 4px; }
    #dashboard #recent {
      max-height: 10rem;
      overflow: auto;
      padding: 8px 12px;
      background: #f4f8f5;
      border: 1px solid #a1bcae;
      border-radius: 8px;
    }
    #dashboard #recent ol { margin: 0; padding-inline-start: 1.5rem; }
    #dashboard #recent li { padding: 8px 4px; }
    #dashboard #recent li + li { border-top: 1px solid #bfd6ca; }
    #dashboard #dashboardAnalytics article {
      padding: 10px 12px;
      background: #f4f8f5;
      border: 1px solid #a1bcae;
      border-radius: 8px;
    }
    #dashboard #dashboardAnalytics article + article { margin-top: 8px; }
    #dashboard #dashboardAnalytics :is(h4, p) { margin: 0; }
    #dashboard #dashboardAnalytics h4 { color: #104d3b; margin-bottom: 4px; }
    @media (max-width: 700px) { #dashboard #accountList { grid-template-columns: repeat(3, minmax(0, 1fr)); } }
    @media (max-width: 420px) { #dashboard #accountList { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
    #cloud .card { background: #fff; border-color: #9db8aa; }
    #cloud .card .card { background: #f8fbf9; }
    #cloud :is(select, textarea, input:not([type="checkbox"]):not([type="radio"]):not([type="range"])) {
      background: #fff;
      border-color: #789787;
    }
    #cloud .media-operation > button.btn { margin: 0 8px 8px 0; }
  `;
  styles.textContent += `
    #cloud > .card:first-of-type { background: #edf5f0; border-color: #aac4b7; }






    #cloud .media-status-card dt { display: grid; place-items: center; overflow-wrap: anywhere; }
    #cloud .media-connection-actions { display: grid; gap: 10px; margin-block: 16px; }
    #cloud .media-connection-row { display: grid; grid-template-columns: 8rem minmax(0,1fr); align-items: start; gap: 10px; padding: 12px; border: 1px solid #cbdcd4; border-radius: 8px; background: #f1f7f3; }
    #cloud .media-connection-row > strong { padding-block: 9px; }
    #cloud .media-connection-buttons { display: flex; flex-wrap: wrap; gap: 8px; align-items: stretch; }
    #cloud .media-connection-buttons .btn { max-width: 100%; min-height: 44px; white-space: normal; text-align: center; }
    @media (max-width: 540px) {
      #cloud .media-connection-row { grid-template-columns: minmax(0,1fr); gap: 6px; }
      #cloud .media-connection-row > strong { padding-block: 0; }
    }
    :is(#reference-youtube-upload, #reference-youtube-manager) .media-youtube-card { background: #edf5f0; border: 1px solid #aac4b7; border-radius: 8px; padding: clamp(12px, 3vw, 22px); margin: 8px 0 16px; min-width: 0; }
    #reference-youtube-manager legend { padding-inline: 6px; color: #0c4b3b; font-weight: 800; }
    #reference-youtube-manager .media-video-editor { padding: clamp(12px, 2vw, 16px); margin-top: 14px; border: 1px solid #b6cfc2; border-radius: 8px; background: #f8fbf9; }
    :is(#reference-youtube-upload, #reference-youtube-manager) :is(input:not([type=checkbox]):not([type=range]), select, textarea) { background: #fff; border: 1px solid #789787; }
    :is(#reference-youtube-upload, #reference-youtube-manager) label { color: #0c4b3b; }
    :is(#reference-youtube-upload, #reference-youtube-manager) .btn { margin: 4px 8px 4px 0; }
    #reference-youtube-upload fieldset { border: 1px solid #b6cfc2; border-radius: 8px; background: #f8fbf9; min-width: 0; margin: 12px 0; }
  `;
  const cloud = $("cloud");
  const account = $("studio-connected-services");
  const report = element("div");
  const connectionInfo = $("studio-service-list");
  const message = element("p");
  message.setAttribute("role", "status");
  report.setAttribute("role", "status");
  const activity = element("ul");
  const details = element("details");
  details.className = "media-job-details";
  const jobSummary = element("summary", "Show upload jobs and activity");
  details.append(jobSummary, activity);
  const jobsMessage = element("p");
  jobsMessage.setAttribute("role", "status");
  const driveMessage = element("p");
  driveMessage.setAttribute("role", "status");
  const files = element("ul");
  const operations = element("div");
  let connected = false, busy = false, videoPage, drivePage, currentFolder = "";
  let lastJob, remoteVideos = [], activeJobs = false, loadingJobs = false;
  let upload = null, verifiedConnection = null;
  const request = (action, payload = {}) => {
    if (!window.googleMediaRequest) throw new Error("Open the deployed HTTPS Admin Portal and sign in as an admin.");
    return window.googleMediaRequest({ action, ...payload });
  };
  const inventoryForm = $("studio-inventory-filters");
  const inventoryMessage = $("studio-inventory-status");
  const inventoryRows = $("studio-inventory-rows");
  const { category: inventoryCategory, program: inventoryProgram, playlist: inventoryPlaylist } = inventoryForm.elements;
  const categoryNames = { "22": "People & Blogs", "27": "Education", "29": "Nonprofits & Activism" };
  let driveInventory = null, youtubeInventory = null, inventoryPlaylists = [];
  let inventoryVersion = 0, playlistVersion = 0, playlistVideos = null;

  async function inventoryPages(action, payload, key) {
    const entries = [];
    let page;
    do {
      const result = await request(action, { ...payload, page });
      entries.push(...result[key]);
      page = result.nextPage;
    } while (page);
    return entries;
  }

  async function loadDriveInventory() {
    const folders = [{ id: "", program: "" }];
    const programs = new Set();
    const items = new Map();
    const visited = new Set();
    const folderType = "application/vnd.google-apps.folder";
    while (folders.length) {
      const { id, program } = folders.shift();
      if (visited.has(id)) continue;
      visited.add(id);
      for (const file of await inventoryPages("drive-list", { parent: id }, "files")) {
        if (file.mimeType === folderType) {
          const name = program || (/^\d{4}$/.test(file.name) ? "" : file.name);
          if (name) programs.add(name);
          folders.push({ id: file.id, program: name });
        } else {
          items.set(file.id, { title: file.name, program, source: "Google Drive",
            category: file.mimeType?.startsWith("image/") ? "Photos" : file.mimeType?.startsWith("video/") ? "Videos" : "Other files" });
        }
      }
    }
    return { programs: [...programs], items: [...items.values()] };
  }

  async function loadYouTubeInventory() {
    const first = await request("youtube-list", { dashboard: true });
    const videos = new Map(first.videos.map(video => [video.id, video]));
    let page = first.nextPage;
    while (page) {
      const result = await request("youtube-list", { dashboard: true, page });
      for (const video of result.videos) videos.set(video.id, video);
      page = result.nextPage;
    }
    return { videos: [...videos.values()].map(video => ({
      ...video, source: "YouTube", program: "", category: video.categoryName || (video.category ? categoryNames[video.category] || "YouTube category " + video.category : "Uncategorized")
    })), playlists: first.playlists };
  }

  function fillInventoryFilter(select, title, options) {
    const selected = select.value;
    select.replaceChildren(new Option(title, ""), ...options.map(([value, label]) => new Option(label, value)));
    if ([...select.options].some(option => option.value === selected)) select.value = selected;
  }

  function renderInventory() {
    const items = [...(driveInventory?.items || []), ...(youtubeInventory || [])];
    const visible = items.filter(item =>
      (!inventoryCategory.value || item.category === inventoryCategory.value) &&
      (!inventoryProgram.value || item.program === inventoryProgram.value) &&
      (!inventoryPlaylist.value || item.source === "YouTube" && playlistVideos?.has(item.id)));
    inventoryRows.replaceChildren(...visible.map(item => {
      const row = element("tr");
      for (const value of [item.title, item.source, item.category, item.program || "—"]) row.append(element("td", value));
      return row;
    }));
    $("studio-inventory-empty").hidden = visible.length > 0;
    const photos = visible.filter(item => item.source === "Google Drive" && item.category === "Photos").length;
    const videos = visible.filter(item => item.source === "YouTube");
    window.setStudioDashboardTotals?.({
      programs: driveInventory ? inventoryProgram.value || inventoryCategory.value || inventoryPlaylist.value ?
        new Set(visible.map(item => item.program).filter(Boolean)).size : driveInventory.programs.length : null,
      photos: driveInventory ? photos : null,
      videos: youtubeInventory ? videos.length : null,
      published: youtubeInventory ? videos.filter(video => video.status === "public" || video.status === "unlisted").length : null
    });
  }

  async function refreshInventory(state) {
    const version = ++inventoryVersion;
    ++playlistVersion;
    inventoryPlaylist.value = "";
    playlistVideos = null;
    feedback(inventoryMessage, "Loading connected Drive and YouTube media...");
    const [driveResult, youtubeResult] = await Promise.allSettled([
      state.drive ? loadDriveInventory() : null,
      state.channel ? loadYouTubeInventory() : null
    ]);
    if (version !== inventoryVersion) return;
    driveInventory = driveResult.value || null;
    youtubeInventory = youtubeResult.value?.videos || null;
    inventoryPlaylists = youtubeResult.value?.playlists || [];
    const categories = new Set([...(driveInventory?.items || []), ...(youtubeInventory || [])].map(item => item.category));
    fillInventoryFilter(inventoryCategory, "All categories", [...categories].sort().map(name => [name, name]));
    fillInventoryFilter(inventoryProgram, "All programs", (driveInventory?.programs || []).sort().map(name => [name, name]));
    fillInventoryFilter(inventoryPlaylist, "All playlists", inventoryPlaylists.map(item => [item.id, item.title]));
    const issues = [[driveResult, "Google Drive", state.drive], [youtubeResult, "YouTube", state.channel]]
      .flatMap(([result, name, active]) => !active ? [name + " is not connected."] :
        result.status === "rejected" ? [name + ": " + result.reason.message] : []);
    feedback(inventoryMessage, issues.join(" "), driveResult.status === "rejected" || youtubeResult.status === "rejected");
    renderInventory();
  }

  inventoryForm.addEventListener("submit", event => {
    event.preventDefault();
    void run(() => status(), inventoryMessage);
  });
  inventoryCategory.addEventListener("change", renderInventory);
  inventoryProgram.addEventListener("change", renderInventory);
  inventoryPlaylist.addEventListener("change", async () => {
    const version = ++playlistVersion;
    const id = inventoryPlaylist.value;
    playlistVideos = null;
    renderInventory();
    if (!id) { feedback(inventoryMessage, ""); return; }
    feedback(inventoryMessage, "Loading playlist videos...");
    try {
      const ids = await inventoryPages("youtube-playlist-items", { id }, "ids");
      if (version !== playlistVersion) return;
      playlistVideos = new Set(ids);
      feedback(inventoryMessage, "");
      renderInventory();
    } catch (error) {
      if (version === playlistVersion) feedback(inventoryMessage, error.message, true);
    }
  });
  async function run(fn, target = message) {
    if (busy) return;
    busy = true;
    account.setAttribute("aria-busy", "true");
    operations.inert = true;
    feedback(target, "Processing…");
    try { feedback(target, await fn() || "Successfully updated."); return true; }
    catch (error) { feedback(target, error.message, true); return false; }
    finally { busy = false; operations.inert = false; account.setAttribute("aria-busy", "false"); }
  }


  for (const row of connectionInfo.querySelectorAll("[data-provider]")) {
    const action = row.querySelector("button");
    action.disabled = false;
    action.addEventListener("click", () => connect(row.dataset.provider));
  }
  function renderConnections(state = {}, requestError) {
    const providers = {
      drive: [state.drive, state.driveError, state.drive?.name],
      youtube: [state.channel, state.channelError, state.channel?.name],
      analytics: [state.analytics, state.analyticsError]
    };
    for (const row of connectionInfo.querySelectorAll("[data-provider]")) {
      const provider = row.dataset.provider;
      const [verified, error, name] = providers[provider];
      const status = row.querySelector(".media-service-status");
      const action = row.querySelector("button");
      status.textContent = verified ? "Connected" : "Not connected";
      status.classList.toggle("connected", Boolean(verified));
      status.title = verified ? [name, state.accounts?.[provider]].filter(Boolean).join(" · ") : error || requestError || "";
      action.textContent = verified ? "Reconnect" : "Connect";
    }
    driveFolderLink.hidden = !(state.driveError && /^[\w-]+$/.test(state.driveFolderId || ""));
    if (!driveFolderLink.hidden) driveFolderLink.href = "https://drive.google.com/drive/folders/" + state.driveFolderId;
    feedback(message, requestError || state.driveError || "", Boolean(requestError || state.driveError));
  }
  async function status() {
    let state;
    try { state = await request("status"); }
    catch (error) {
      verifiedConnection = null;
      connected = false;
      renderConnections({}, error.message);
      void refreshInventory({});
      updateUploadAvailability();
      throw error;
    }
    verifiedConnection = state;
    connected = state.connected === true;
    updateUploadAvailability();
    renderConnections(state);
    void refreshInventory(state);
    if (state.drive) {
      try {
        const { names } = await request("drive-programs");
        setPrograms(names);
      } catch (error) { feedback(programMessage, error.message, true); }
    } else setPrograms([]);
    return state.driveError ? "Google Drive needs attention. Open the Drive status for details." : "Account status refreshed.";
  }
  function connect(provider) {
    if (busy) return;
    const popup = window.open("about:blank", "_blank");
    if (!popup) { feedback(message, "Allow the Google sign-in popup and try again.", true); return; }
    popup.opener = null;
    return run(async () => {
      try {
        const { url } = await request("connect", { provider });
        popup.location.replace(url);
        const deadline = Date.now() + 5 * 60 * 1000;
        const watch = setInterval(() => {
          if (Date.now() > deadline) { clearInterval(watch); return; }
          let completed = false;
          try {
            completed = new URL(popup.location.href).searchParams.get("mediaOAuth") === "connected";
          } catch {}
          if (!completed && !popup.closed) return;
          if (busy) return;
          clearInterval(watch);
          if (completed) popup.close();
          void run(status);
        }, 1000);
        return "Complete Google consent in the popup.";
      } catch (error) { popup.close(); throw error; }
    });
  }
  const authorizeDriveFolder = async () => {
    await window.authorizeStudioDriveFolder(await request("drive-picker"));
    await status();
    if (!verifiedConnection?.drive) throw new Error(verifiedConnection?.driveError || "Drive folder verification failed.");
    return "Drive folder successfully verified.";
  };
  const actions = element("div");
  actions.className = "media-connection-actions";
  function actionRow(label, ...buttons) {
    const row = element("div");
    row.className = "media-connection-row";
    const controls = element("div");
    controls.className = "media-connection-buttons";
    controls.append(...buttons);
    row.append(element("strong", label), controls);
    actions.append(row);
  }
  actionRow("Google Drive", button("Authorize Drive Folder", () => run(authorizeDriveFolder)));
  actionRow("Account access",
    button("Test Connection", () => run(status)), button("Refresh Status", () => run(status), "primary"),
    button("Disconnect Accounts", () => {
      if (!connected || !confirm("Revoke this portal’s Google permissions and disconnect all Google connections?")) return;
      run(async () => { await request("disconnect"); await status(); return "Google confirmed revocation."; });
    }, "danger")
  );
  const driveFolderLink = link("Open configured folder in Google Drive", "https://drive.google.com/");
  driveFolderLink.hidden = true;
  account.append(actions, message, driveFolderLink);
  const cloudHeader = cloud.querySelector(".studio-tab-header");
  cloud.prepend(account);
  if (cloudHeader) account.before(cloudHeader);
  const uploadForm = element("form");
  uploadForm.className = "card media-youtube-card";
  const kind = field(uploadForm, "Destination", "kind", "select", [
    ["drive-photo","Google Drive photo"],
    ["youtube-video","YouTube video"], ["youtube-thumbnail","YouTube thumbnail"]
  ]);
  kind.id = "cloud-upload-kind";
  const media = field(uploadForm, "Media file", "media", "file");
  media.required = true;
  const watermark = field(uploadForm, "Apply Trust watermark", "watermark", "checkbox");
  watermark.defaultChecked = true;
  watermark.closest("label").classList.add("media-inline-check");
  const logoWidth = field(uploadForm, "", "logoWidth", "range");
  Object.assign(logoWidth, { id: "media-upload-logo-width", min: 8, max: 30, defaultValue: 18 });
  const widthTitle = element("span", "Logo Width (");
  const widthDisplay = element("output", "18%");
  widthDisplay.setAttribute("for", logoWidth.id);
  widthTitle.append(widthDisplay, ")");
  logoWidth.before(widthTitle);
  const syncLogoWidth = () => { widthDisplay.value = logoWidth.value + "%"; };
  logoWidth.addEventListener("input", syncLogoWidth);
  uploadForm.addEventListener("reset", () => queueMicrotask(syncLogoWidth));
  const program = field(uploadForm, "Program", "program", "select", [["","Select a Drive program"],["__new","Add new category…"]]);
  const programMessage = element("p");
  programMessage.setAttribute("role", "status");
  program.closest("label").after(programMessage);
  let newProgram = "";
  function setPrograms(names) {
    const previous = program.value;
    program.replaceChildren(new Option("Select a Drive program", ""), ...names.map(name => new Option(name, name)), new Option(newProgram || "Add new category…", "__new"));
    if ([...program.options].some(option => option.value === previous)) program.value = previous;
    feedback(programMessage, "");
    window.setDriveProgramCategories?.(names);
  }
  program.addEventListener("change", () => {
    if (program.value !== "__new") return;
    newProgram = (prompt("New Drive program/category name") || "").trim().slice(0, 120);
    program.options[program.options.length - 1].text = newProgram || "Add new category…";
    if (!newProgram) program.value = "";
  });
  const title = field(uploadForm, "Video title", "title", "text");
  title.maxLength = 100;
  const description = field(uploadForm, "Description", "description", "textarea");
  const tags = field(uploadForm, "Tags / hashtags", "tags", "text");
  tags.placeholder = "Separate tags with commas";
  tags.maxLength = 400;
  const category = field(uploadForm, "Category", "category", "select", [["29","Nonprofits & Activism"],["27","Education"],["22","People & Blogs"]]);
  const format = field(uploadForm, "Format", "format", "select", [["video","Normal video"],["shorts","Shorts"]]);
  const youtubeProgram = field(uploadForm, "Program", "youtubeProgram", "select", [["","Select program"]]);
  youtubeProgram.className = "programSelect";
  const publishDate = field(uploadForm, "Publish Date & Time (IST)", "publishDate", "datetime-local");
  const thumbnailAction = element("div");
  thumbnailAction.append(element("strong", "Thumbnail"), button("Upload separately", () => window.selectMediaUpload("youtube-thumbnail")));
  const visibility = field(uploadForm, "Visibility", "visibility", "select", [["private","Private"],["unlisted","Unlisted"],["public","Public"]]);
  const audience = field(uploadForm, "Audience", "audience", "select", [["","Select audience"],["no","Not made for kids"],["yes","Made for kids"]]);
  const playlist = field(uploadForm, "Playlist", "playlist", "select", [["","No playlist"]]);
  const playlistFields = element("fieldset");
  playlistFields.append(element("legend", "Create New Playlist"));
  playlistFields.hidden = true;
  const playlistName = field(playlistFields, "Playlist name", "playlistName", "text");
  playlistName.maxLength = 150;
  const playlistVisibility = field(playlistFields, "Playlist visibility", "playlistVisibility", "select", [["private", "Private"], ["unlisted", "Unlisted"], ["public", "Public"]]);
  const playlistDescription = field(playlistFields, "Playlist description", "playlistDescription", "textarea");
  const playlistMessage = element("p");
  playlistMessage.setAttribute("role", "status");
  playlistFields.append(button("Create Playlist", () => run(async () => {
    if (!playlistName.value.trim()) throw new Error("Enter a playlist name.");
    const created = await request("youtube-playlist-create", { title: playlistName.value, visibility: playlistVisibility.value, description: playlistDescription.value });
    playlist.add(new Option(created.title, created.id), playlist.options.length - 1);
    playlist.value = created.id;
    playlistFields.hidden = true;
    playlistName.value = playlistDescription.value = "";
    return "Playlist successfully created and selected."; 
  }, playlistMessage), "primary"), button("Cancel", () => { playlist.value = ""; playlistFields.hidden = true; }));
  playlist.add(new Option("+ Create New Playlist", "__new"));
  playlist.addEventListener("change", () => { playlistFields.hidden = playlist.value !== "__new"; });
  uploadForm.append(playlistFields, playlistMessage);
  const thumbnailVideo = field(uploadForm, "Video to update", "videoId", "select", [["","Select video"]]);
  const consent = field(uploadForm, "I confirm I have permission to upload this media", "consent", "checkbox");
  consent.required = true;
  const progress = element("progress");
  progress.max = 100;
  progress.value = 0;
  const submit = element("button", "Upload Media");
  submit.className = "btn btn-primary";
  submit.type = "submit";
  const uploadHint = element("p");
  uploadHint.className = "muted";
  uploadHint.setAttribute("role", "status");
  function updateUploadAvailability() {
    const local = location.protocol === "file:" || new URL(document.baseURI).protocol === "file:";
    const drive = kind.value.startsWith("drive");
    const ready = drive ? verifiedConnection?.drive : verifiedConnection?.channel;
    submit.disabled = local || !ready || Boolean(upload) || Boolean(lastJob) || !overlay.hidden;
    uploadHint.textContent = local ? "Cloud uploading needs the deployed HTTPS Admin Portal. This copy is opened from a local file." :
      !verifiedConnection?.connected ? "Connect your Google account and refresh status to enable cloud uploads." :
      !ready ? (drive ? "Verify access to the configured Drive folder." : "Connect and verify the Trust YouTube channel.") : "";
  }
  const overlay = element("div", "Upload in progress. Keep this tab open until staging is complete.");
  overlay.setAttribute("role", "status");
  overlay.hidden = true;
  function updateDestination() {
    const yt = kind.value === "youtube-video";
    const thumb = kind.value === "youtube-thumbnail";
    for (const control of [title, description, visibility, audience, playlist, tags, category, format, youtubeProgram, publishDate]) control.closest("label").hidden = !yt;
    thumbnailVideo.closest("label").hidden = !thumb;
    kind.closest("label").hidden = yt;
    thumbnailAction.hidden = youtubeNotice.hidden = draft.hidden = social.hidden = !yt;
    publishingHeading.textContent = yt ? "YouTube Publishing" : thumb ? "YouTube Thumbnail Upload" : "Google Drive Photo Upload";
    mediaLabel.textContent = yt ? "Video File" : thumb ? "Thumbnail File" : "Photo File";
    submit.textContent = lastJob || upload || !overlay.hidden ? "Processing..." : yt ? "Publish to YouTube" : "Upload Media";
    program.closest("label").hidden = !kind.value.startsWith("drive");
    title.required = audience.required = yt;
    playlistFields.hidden = !yt || playlist.value !== "__new";
    if (!yt) playlistMessage.textContent = "";
    thumbnailVideo.required = thumb;
    program.required = kind.value.startsWith("drive");
    media.accept = thumb ? "image/jpeg,image/png" : kind.value === "drive-photo" ? "image/jpeg,image/png,image/webp" : "video/*";
    updateUploadAvailability();
  }
  kind.addEventListener("change", async () => {
    updateDestination();
    if (kind.value === "youtube-video" && verifiedConnection?.channel) {
      try { await listYouTube(); }
      catch (error) { feedback(report, error.message, true); }
    }
  });
  uploadForm.addEventListener("reset", () => queueMicrotask(() => {
    updateDestination();
    if (!upload) { progress.value = 0; report.textContent = ""; }
  }));
  const publishingHeading = element("h3", "YouTube Publishing");
  const youtubeNotice = element("p", "Direct upload to YouTube. Short classification depends on the uploaded video. Scheduled uploads require Private visibility.");
  youtubeNotice.className = "notice";
  const draft = button("Save Draft", () => {
    const form = $("videoForm");
    for (const [name, value] of Object.entries({
      program: youtubeProgram.value, playlist: playlist.value && playlist.value !== "__new" ? playlist.selectedOptions[0].textContent : "", title: title.value, description: description.value, tags: tags.value,
      category: category.selectedOptions[0].textContent, format: format.selectedOptions[0].textContent,
      visibility: visibility.selectedOptions[0].textContent, audience: audience.value ? audience.selectedOptions[0].textContent : "",
      publishDate: publishDate.value, logoWidth: logoWidth.value
    })) form.elements[name].value = value;
    form.elements.watermark.checked = watermark.checked;
    form.elements.consent.checked = consent.checked;
    form.elements.logoWidth.dispatchEvent(new Event("input"));
    form.requestSubmit();
  });
  const social = button("Send to Social Media", () => {
    showMediaView(4, 0);
    $("studio-social-caption").value = [title.value, description.value, tags.value].filter(Boolean).join("\n\n");
    $("studio-social-program").value = youtubeProgram.value;
  }, "primary");
  const grid = element("div");
  grid.className = "yt-publishing-grid";
  const mediaLabel = element("span", "Video File");
  media.closest("label").firstChild.replaceWith(mediaLabel);
  const label = control => control.closest("label");
  grid.append(...[kind, program, youtubeProgram, media, title, playlist].map(label),
    thumbnailAction, ...[audience, visibility, publishDate, category, format, tags, logoWidth, thumbnailVideo].map(label));
  const buttons = element("div");
  buttons.className = "actions yt-publishing-actions";
  buttons.append(draft, submit, social);
  const uploadOptions = element("div");
  uploadOptions.className = "checks studio-upload-choices";
  uploadOptions.append(label(watermark), label(consent));
  uploadForm.replaceChildren(publishingHeading, grid, programMessage, playlistFields, playlistMessage,
    label(description), youtubeNotice, uploadOptions, uploadHint, buttons, progress, overlay, report);
  uploadForm.addEventListener("submit", async event => {
    event.preventDefault();
    if (upload || submit.disabled || !uploadForm.reportValidity()) return;
    if (!window.tus?.Upload) { feedback(report, "Resumable-upload library could not load.", true); return; }
    const file = media.files[0];
    if (!file || !consent.checked) return;
    if (kind.value === "youtube-video" && playlist.value === "__new") {
      feedback(report, "Create the playlist or choose another playlist before uploading.", true);
      return;
    }
    const publishAt = kind.value === "youtube-video" && publishDate.value ? new Date(publishDate.value + "+05:30") : null;
    if (publishAt && (visibility.value !== "private" || !(publishAt.getTime() > Date.now()))) {
      feedback(report, "Choose Private visibility and a future publish date.", true);
      return;
    }
    submit.disabled = true;
    submit.textContent = "Processing...";
    progress.value = 0;
    overlay.hidden = false;
    feedback(report, "Preparing private staging…");
    try {
      const staged = await request("stage", {
        kind: kind.value, program: program.value === "__new" ? newProgram : program.value, title: title.value, description: description.value,
        tags: kind.value === "youtube-video" ? tags.value : "", categoryId: category.value, format: format.value,
        publishAt: publishAt?.toISOString(), visibility: visibility.value, madeForKids: audience.value === "yes", playlist: kind.value === "youtube-video" ? playlist.value : "",
        videoId: thumbnailVideo.value, watermark: watermark.checked, logoWidth: Number(logoWidth.value), consent: consent.checked, size: file.size, filename: file.name
      });
      await new Promise((resolve, reject) => {
        upload = new window.tus.Upload(file, {
          endpoint: staged.endpoint, headers: { "x-signature": staged.signature },
          chunkSize: 6 * 1024 * 1024, uploadDataDuringCreation: true, storeFingerprintForResuming: false,
          retryDelays: [0, 1000, 3000, 5000, 10000],
          metadata: { bucketName: staged.bucket, objectName: staged.source, contentType: file.type || "application/octet-stream" },
          onProgress: (sent, total) => { progress.value = sent / total * 100; report.textContent = "Staging · " + Math.floor(progress.value) + "%"; },
          onSuccess: resolve, onError: error => {
            const status = error.originalResponse?.getStatus();
            reject(new Error(status ? "Private staging upload failed (HTTP " + status + ")." : "Private staging upload could not reach Supabase Storage."));
          }
        });
        upload.start();
      });
      await request("queue", { id: staged.id });
      lastJob = staged.id;
      activeJobs = true;
      report.textContent = "Queued. The worker will process the file and upload it to Google.";
      void loadHistory().catch(error => feedback(jobsMessage, error.message, true));
    } catch (error) { feedback(report, error.message, true); }
    finally { upload = null; overlay.hidden = true; updateDestination(); }
  });
  async function loadHistory() {
    if (loadingJobs) return;
    loadingJobs = true;
    try {
    const data = await request("history");
    activeJobs = data.jobs.some(job => ["queued", "processing"].includes(job.status));
    activity.replaceChildren();
    jobSummary.textContent = "Upload jobs and activity (" + (data.jobs.length + data.events.length) + ")";
    for (const job of data.jobs) {
      const row = element("li", job.request.filename + " · " + job.stage + (job.error ? " · " + job.error : ""));
      if (job.result?.url) row.append(" ", link("Open on Google", job.result.url));
      if (job.result?.visibility) row.append(" · " + job.result.visibility);
      if (job.result?.warning) row.append(" · " + job.result.warning);
      if (job.status === "queued") row.append(" ", button("Cancel Queued Upload", () => {
        if (!confirm("Cancel this queued upload?")) return;
        return run(async () => {
          await request("cancel-queued", { id: job.id });
          await loadHistory();
          return "Queued upload cancelled.";
        }, jobsMessage);
      }, "danger"));
      if (job.status === "failed") row.append(" ", button("Retry", () => run(async () => {
        await request("retry", { id: job.id }); await loadHistory(); return "Upload queued for retry.";
      }, jobsMessage)));
      activity.append(row);
      if (job.id === lastJob) {
        feedback(report, job.status === "done" ? "Successfully uploaded." + (job.result?.warning ? " " + job.result.warning : "") : job.stage + (job.error ? " — " + job.error : ""), Boolean(job.error));
        if (["done", "failed", "cancelled"].includes(job.status)) {
          lastJob = null;
          updateDestination();
        }
        if (job.status === "done") {
          if (!job.result?.warning) parent.showAdminSuccess?.("Media uploaded successfully.");
          if (job.request.playlistName) {
            playlist.value = "";
            void listYouTube().catch(error => feedback(report, "Successfully uploaded. Playlist refresh failed: " + error.message, true));
          }
          if (job.request.kind.startsWith("drive")) void status().catch(() => {});
        }
      }
    }
    for (const event of data.events) activity.append(element("li", new Date(event.created_at).toLocaleString() + " · " + event.action));
    } finally { loadingJobs = false; }
  }
  async function listDrive(parent = "", page) {
    const response = await request("drive-list", { parent, page });
    currentFolder = response.parent.id;
    drivePage = response.nextPage;
    if (!page) files.replaceChildren();
    for (const file of response.files) {
      const row = element("li");
      if (file.mimeType === "application/vnd.google-apps.folder") row.append(button(file.name, () => run(() => listDrive(file.id), driveMessage)));
      else {
        row.append(link(file.name, file.webViewLink || "https://drive.google.com/open?id=" + file.id), " ",
          button("Move to Trash", () => {
            if (!confirm("Move this Google Drive file to Trash?")) return;
            run(async () => { await request("drive-trash", { id: file.id }); await listDrive(currentFolder); return "Google confirmed the move to Trash."; }, driveMessage);
          }));
      }
      files.append(row);
    }
    return "Showing Drive folder " + response.parent.name + ".";
  }
  const videoEditor = element("form");
  const selected = field(videoEditor, "Channel video", "id", "select", [["","Select video"]]);
  selected.required = true;
  const editTitle = field(videoEditor, "Title", "title", "text");
  editTitle.required = true;
  const editDescription = field(videoEditor, "Description", "description", "textarea");
  selected.addEventListener("change", () => {
    const video = remoteVideos.find(item => item.id === selected.value);
    editTitle.value = video?.title || "";
    editDescription.value = video?.description || "";
  });
  const editSubmit = element("button", "Save YouTube Changes");
  editSubmit.className = "btn btn-primary";
  editSubmit.type = "submit";
  const editMessage = element("p");
  editMessage.setAttribute("role", "status");
  videoEditor.className = "media-operation media-video-editor";
  videoEditor.hidden = true;
  videoEditor.prepend(element("h4", "Edit channel video"));
  videoEditor.append(editSubmit, button("Delete Video", () => {
    if (!selected.value || !confirm("Permanently delete this video from the Trust YouTube channel?")) return;
    run(async () => { await request("youtube-delete", { id: selected.value }); await listYouTube(); return "YouTube confirmed deletion."; }, editMessage);
  }), editMessage);
  videoEditor.addEventListener("submit", event => {
    event.preventDefault();
    if (editSubmit.disabled) return;
    editSubmit.disabled = true;
    editSubmit.textContent = "Processing...";
    void run(async () => {
      await request("youtube-edit", { id: selected.value, title: editTitle.value, description: editDescription.value });
      const video = remoteVideos.find(item => item.id === selected.value);
      if (video) {
        video.title = editTitle.value;
        video.description = editDescription.value;
        selected.selectedOptions[0].text = video.title;
        renderManagedVideos();
      }
      selected.value = editTitle.value = editDescription.value = "";
      return "Successfully updated!";
    }, editMessage).then(success => {
      if (success) parent.showAdminSuccess?.("YouTube changes saved successfully.");
    }).finally(() => {
      editSubmit.disabled = false;
      editSubmit.textContent = "Save YouTube Changes";
    });
  });

  function renderManagedVideos() {
    const rows = remoteVideos.map(video => {
      const row = element("tr");
      const url = element("td");
      url.append(link("Watch on YouTube", "https://www.youtube.com/watch?v=" + encodeURIComponent(video.id)));
      const actions = element("td");
      actions.append(button("Edit", () => {
        selected.value = video.id;
        selected.dispatchEvent(new Event("change"));
        videoEditor.hidden = false;
        editTitle.focus();
      }), " ", button("Delete", () => {
        if (!confirm("Permanently delete this video from the Trust YouTube channel?")) return;
        return run(async () => {
          await request("youtube-delete", { id: video.id });
          remoteVideos = remoteVideos.filter(item => item.id !== video.id);
          renderManagedVideos();
          if (selected.value === video.id) videoEditor.hidden = true;
          try { await listYouTube(); }
          catch { return "Video deleted. Refresh the channel list to update the available videos."; }
          return "YouTube confirmed deletion.";
        }, editMessage);
      }, "danger"));
      const status = video.status ? video.status[0].toUpperCase() + video.status.slice(1) : "—";
      row.append(element("td", video.title), element("td", "YouTube"), url, element("td", status), actions);
      return row;
    });
    $("studio-youtube-videos").replaceChildren(...rows);
    window.setStudioLibraryVideos?.(remoteVideos);
  }
  async function listYouTube(page) {
    const data = await request("youtube-list", { page });
    videoPage = data.nextPage;
    remoteVideos = page ? [...new Map([...remoteVideos, ...data.videos].map(video => [video.id, video])).values()] : data.videos;
    renderManagedVideos();
    for (const select of [selected, thumbnailVideo, playlist]) {
      const old = select.value;
      const list = select === playlist ? data.playlists : remoteVideos;
      select.replaceChildren(new Option(select === playlist ? "No playlist" : "Select video", ""), ...list.map(item => new Option(item.title, item.id)));
      if (select === playlist) select.add(new Option("+ Create New Playlist", "__new"));
      if ([...select.options].some(option => option.value === old)) select.value = old;
    }
    selected.dispatchEvent(new Event("change"));
  }
  const youtubeManager = element("fieldset");
  youtubeManager.className = "card media-operation media-youtube-card";
  youtubeManager.style.minWidth = "0";
  youtubeManager.append(
    element("legend", "Manage YouTube Videos"),
    button("Load Channel Videos & Playlists", () => run(() => listYouTube(), editMessage)),
    button("Load More Videos", () => videoPage && run(() => listYouTube(videoPage), editMessage)),
    videoEditor, editMessage
  );
  operations.className = "card";
  const driveBrowser = element("div");
  driveBrowser.className = "card media-operation";
  driveBrowser.append(
    element("h3", "Google Drive Files"),
    element("p", "Browse files and program folders in the configured Media Drive folder."),
    button("Open Root Folder", () => run(() => listDrive(), driveMessage)),
    button("Authorize Drive Folder", () => run(authorizeDriveFolder, driveMessage)),
    button("Load More Files", () => drivePage && run(() => listDrive(currentFolder, drivePage), driveMessage)), driveMessage, files
  );
  const jobs = element("div");
  jobs.className = "card media-operation";
  const jobsHeader = element("div");
  jobsHeader.className = "media-card-header";
  jobsHeader.append(element("h3", "Upload Jobs & Activity"), button("Refresh Jobs", () => run(loadHistory, jobsMessage), "primary"));
  jobs.append(jobsHeader, jobsMessage, details);
  operations.append(jobs);
  const youtubeUpload = $("reference-youtube-upload");
  const driveUpload = element("details");
  driveUpload.className = "card";
  driveUpload.append(element("summary", "Advanced Google Drive upload"));
  $("photos").append(driveUpload);
  $("reference-drive-browser").append(driveBrowser);
  $("reference-youtube-manager").append(youtubeManager);

  const reportForm = $("media-report-form");
  const reportFeedback = $("media-report-feedback");
  const { from, to, platform } = reportForm.elements;
  const endDate = Date.now() - 2 * 86400000;
  to.value = new Date(endDate).toISOString().slice(0, 10);
  from.value = new Date(endDate - 29 * 86400000).toISOString().slice(0, 10);
  const metricsFormat = new Intl.NumberFormat("en-IN");
  const activityFormat = new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Kolkata" });
  const activityDay = new Intl.DateTimeFormat("en-CA", {timeZone:"Asia/Kolkata",year:"numeric",month:"2-digit",day:"2-digit"});
  let reportMetrics, reportRange, reportHistory = [], reportVersion = 0, reportBusy = false;
  const visiblePlatforms = () => [...platform.options].slice(1).map(option => option.value)
    .filter(name => platform.value === "All" || platform.value === name);
  const selectedMetrics = () => reportRange === from.value + "/" + to.value && visiblePlatforms().includes("YouTube") ? reportMetrics : null;
  const performanceRows = () => visiblePlatforms().map(name => [name, null, name === "YouTube" ? selectedMetrics()?.views : null, null]);
  const reportAuditRows = () => reportHistory.filter(entry => {
    const parts = Object.fromEntries(activityDay.formatToParts(new Date(entry.date)).map(part => [part.type, part.value]));
    const day = [parts.year, parts.month, parts.day].join("-");
    return (!from.value || day >= from.value) && (!to.value || day <= to.value);
  }).map(item => [activityFormat.format(new Date(item.date)), "Signed-in admin", item.action, item.status]);
  function renderReportTable(id, rows, empty) {
    const body = $(id);
    body.replaceChildren(...rows.map(row => {
      const tr = element("tr");
      for (const value of row) tr.append(element("td", value == null ? "—" : typeof value === "number" ? metricsFormat.format(value) : value));
      return tr;
    }));
    if (!rows.length) {
      const tr = element("tr");
      const td = element("td", empty);
      td.colSpan = 4;
      tr.append(td);
      body.append(tr);
    }
  }
  function renderMediaReport() {
    const metrics = selectedMetrics();
    $("media-report-views").textContent = metrics ? metricsFormat.format(metrics.views) : "—";
    $("media-report-followers").textContent = metrics ? metricsFormat.format(metrics.subscribers) : "—";
    renderReportTable("media-report-performance", performanceRows());
    renderReportTable("media-report-audit", reportAuditRows(), "No activity in this period.");
  }
  window.refreshMediaReport = async () => {
    const version = ++reportVersion;
    const start = from.value, end = to.value;
    const wantYouTube = visiblePlatforms().includes("YouTube");
    const exportButton = $("media-report-export");
    if (!start || !end || start > end) {
      reportBusy = false;
      exportButton.disabled = false;
      renderMediaReport();
      feedback(reportFeedback, "Select a valid date range.", true);
      return;
    }
    reportBusy = true;
    exportButton.disabled = true;
    feedback(reportFeedback, "Refreshing report…");
    const [metrics, history] = await Promise.allSettled([
      wantYouTube ? Promise.resolve().then(() => request("analytics-report", { from: start, to: end })) : Promise.resolve(null),
      Promise.resolve().then(() => request("history"))
    ]);
    if (version !== reportVersion) return;
    reportBusy = false;
    exportButton.disabled = false;
    reportMetrics = metrics.value?.analytics;
    reportRange = start + "/" + end;
    if (history.status === "fulfilled") {
      reportHistory = [
        ...history.value.events.map(event => ({ date: event.created_at, action: event.action.replaceAll("_", " "), status: "Recorded" })),
        ...history.value.jobs.map(job => ({ date: job.created_at, action: "Media upload", status: job.stage || job.status }))
      ].filter(item => Number.isFinite(Date.parse(item.date))).sort((a, b) => Date.parse(b.date) - Date.parse(a.date));
    }
    renderMediaReport();
    const issues = [metrics.reason?.message, history.reason?.message].filter(Boolean);
    feedback(reportFeedback, [...new Set(issues)].join(" ") || (wantYouTube && !reportMetrics ? "Connect YouTube Analytics to load views and subscribers gained." : "Report refreshed."), Boolean(issues.length));
  };
  renderMediaReport();
  reportForm.addEventListener("submit", event => { event.preventDefault(); void window.refreshMediaReport(); });
  reportForm.addEventListener("change", () => { renderMediaReport(); void window.refreshMediaReport(); });
  $("media-report-export").addEventListener("click", () => {
    if (reportBusy) return;
    try {
      window.downloadStudioReport(
        [["Platform", "Reach", "Views", "Engagement", "Followers gained"], ...performanceRows().map(row => [...row, row[0] === "YouTube" ? selectedMetrics()?.subscribers : null])],
        [["Date (IST)", "User", "Action", "Status"], ...reportAuditRows()]
      );
    } catch (error) { feedback(reportFeedback, error.message, true); }
  });

  window.selectMediaUpload = destination => {
    if (upload || !overlay.hidden) return;
    const inDrive = destination.startsWith("drive");
    const target = inDrive ? driveUpload : youtubeUpload;
    if (uploadForm.parentElement !== target) target.append(uploadForm);
    if (!inDrive) driveUpload.open = false;
    for (const option of kind.options) option.hidden = option.disabled = option.value.startsWith("drive") !== inDrive;
    if (kind.value !== destination) {
      kind.value = destination;
      updateDestination();
    }
  };
  driveUpload.addEventListener("toggle", () => {
    if (driveUpload.open && !driveUpload.contains(uploadForm)) window.selectMediaUpload("drive-photo");
  });
  let listing = false;
  window.preparedVideoToPublishing = form => {
    if (upload || !overlay.hidden) return;
    showMediaView(3, 1);
    window.selectMediaUpload("youtube-video");
    const fields = form.elements;
    youtubeProgram.value = fields.program.value;
    title.value = fields.title.value;
    description.value = fields.description.value;
    tags.value = fields.tags.value;
    category.value = [...category.options].find(option => option.textContent === fields.category.value)?.value || "29";
    format.value = fields.format.value === "Shorts" ? "shorts" : "video";
    visibility.value = fields.visibility.value.toLowerCase();
    audience.value = fields.audience.value === "Made for kids" ? "yes" : fields.audience.value ? "no" : "";
    publishDate.value = fields.publishDate.value;
    logoWidth.value = fields.logoWidth.value;
    syncLogoWidth();
    watermark.checked = fields.watermark.checked;
    consent.checked = fields.consent.checked;
    media.value = "";
    if (fields.videoFile.files.length) media.files = fields.videoFile.files;
    feedback(report, "Preparation details copied. Confirm the playlist and thumbnail before publishing.");
    uploadForm.scrollIntoView({ block: "nearest" });
  };
  window.refreshYouTubeStudio = async () => {
    render();
    if (!verifiedConnection?.channel || listing) return;
    listing = true;
    try { await listYouTube(); }
    catch (error) { feedback(report, error.message, true); feedback(editMessage, error.message, true); }
    finally { listing = false; }
  };
  cloud.append(operations);
  window.selectMediaUpload("youtube-video");
  updateDestination();
  renderConnections();
  setInterval(() => { if (activeJobs && !document.hidden) loadHistory().catch(() => {}); }, 5000);
  document.addEventListener("google-media-ready", () => run(async () => { await status(); await loadHistory(); }), { once: true });
  window.refreshGoogleMedia = tab => {
    if (tab === "cloud" || tab === "dashboard") return run(async () => { await status(); await loadHistory(); });
  };
  window.isCloudUploadBusy = () => Boolean(upload);
})();
