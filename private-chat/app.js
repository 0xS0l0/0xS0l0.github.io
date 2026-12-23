/* =====================================
   PRIVATE GALAXY CHAT
   COMPLETE JAVASCRIPT
===================================== */


/* =====================================
   1. SUPABASE CONFIGURATION
===================================== */

const SUPABASE_URL = "https://yowyebajissowgofwrtw.supabase.co";

const SUPABASE_KEY = "sb_publishable_1x1XNVf_TMSyYKBUTbRd3w_Vd8vPObE";

const client = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);


/* =====================================
   2. PARTICIPANTS
===================================== */

const participants = {
    "0xsolo1811@gmail.com": "Moon",
    "vathsalag452@gmail.com": "Venus"
};

let currentUser = null;
let chatChannel = null;
let isSending = false;
let swRegistration = null;
let hasSubscribedBefore = false;
let replyingTo = null;
let markReadTimer = null;

const messagesById = new Map();
const messageEls = new Map();

const renderedMessageIds = new Set();


/* =====================================
   3. DOM ELEMENTS
===================================== */

const loginPage = document.getElementById("loginPage");
const chatPage = document.getElementById("chatPage");

const loginForm = document.getElementById("loginForm");
const messageForm = document.getElementById("messageForm");

const messagesBox = document.getElementById("messages");

const loginButton = document.getElementById("loginButton");
const loginError = document.getElementById("loginError");

const messageInput = document.getElementById("messageInput");
const sendButton = document.getElementById("sendButton");

const themeButton = document.getElementById("themeButton");
const themeColorMeta = document.getElementById("themeColorMeta");

const notifyButton = document.getElementById("notifyButton");

const emojiButton = document.getElementById("emojiButton");
const emojiPicker = document.getElementById("emojiPicker");

const replyBar = document.getElementById("replyBar");
const replyBarSender = document.getElementById("replyBarSender");
const replyBarSnippet = document.getElementById("replyBarSnippet");
const replyCancel = document.getElementById("replyCancel");


/* =====================================
   4. PAGE MANAGEMENT
===================================== */

function showLogin() {
    loginPage.classList.remove("hidden");
    chatPage.classList.add("hidden");
}

function showChat() {
    loginPage.classList.add("hidden");
    chatPage.classList.remove("hidden");
}


/* =====================================
   5. THEMES: MOON & VENUS
===================================== */

const THEME_COLORS = {
    moon: "#090b20",
    venus: "#1a0b22"
};

function applyTheme(theme) {

    if (theme !== "venus") theme = "moon";

    document.body.dataset.theme = theme;

    // Button shows the theme you will switch TO.

    themeButton.textContent = theme === "moon" ? "♀️" : "🌙";

    themeButton.setAttribute(
        "aria-label",
        theme === "moon" ? "Switch to Venus theme" : "Switch to Moon theme"
    );

    themeColorMeta.setAttribute("content", THEME_COLORS[theme]);

    localStorage.setItem("chat-theme", theme);

}

// Old saved values ("dark"/"light") fall back to Moon.

const savedTheme = localStorage.getItem("chat-theme");

applyTheme(savedTheme === "venus" ? "venus" : "moon");

themeButton.addEventListener("click", () => {

    applyTheme(document.body.dataset.theme === "moon" ? "venus" : "moon");

});


/* =====================================
   6. EMOJI PICKER
===================================== */

emojiButton.addEventListener("click", () => {

    emojiPicker.classList.toggle("hidden");

});

emojiPicker.querySelectorAll("button").forEach(button => {

    // Keep focus in the input so the keyboard stays open.

    button.addEventListener("mousedown", e => e.preventDefault());

    button.addEventListener("click", () => {

        const emoji = button.textContent;

        const start = messageInput.selectionStart;

        const end = messageInput.selectionEnd;

        messageInput.setRangeText(emoji, start, end, "end");

        messageInput.focus();

        emojiPicker.classList.add("hidden");

    });

});

// Close emoji picker when clicking outside.

document.addEventListener("click", event => {

    if (
        !emojiPicker.contains(event.target) &&
        !emojiButton.contains(event.target)
    ) {

        emojiPicker.classList.add("hidden");

    }

});


/* =====================================
   7. MESSAGE TIME FORMAT
===================================== */

function formatTime(date) {

    return new Date(date).toLocaleString([], {
        dateStyle: "medium",
        timeStyle: "short"
    });

}


/* =====================================
   8. NOTIFICATIONS + VIBRATION + SOUND
===================================== */

async function registerServiceWorker() {

    if (!("serviceWorker" in navigator)) return;

    try {

        swRegistration = await navigator.serviceWorker.register("sw.js");

    } catch (error) {

        console.error("Service worker error:", error);

    }

}

function updateNotifyButton() {

    if (!("Notification" in window)) {

        notifyButton.classList.add("hidden");

        return;

    }

    const granted = Notification.permission === "granted";

    notifyButton.textContent = granted ? "🔔" : "🔕";

    notifyButton.title = granted ? "Notifications on" : "Enable notifications";

}

async function requestNotificationPermission() {

    if (!("Notification" in window)) return;

    if (Notification.permission === "default") {

        try {

            await Notification.requestPermission();

        } catch (error) {

            console.error("Notification permission error:", error);

        }

    }

    updateNotifyButton();

}

notifyButton.addEventListener("click", () => {

    if (Notification.permission === "denied") {

        alert("Notifications are blocked. Enable them in your browser's site settings.");

        return;

    }

    requestNotificationPermission();

});


/* ---------- Beep sound (Web Audio API) ---------- */

let audioCtx = null;

// Browsers only allow sound after a user gesture,
// so the first tap or keypress unlocks audio.

function unlockAudio() {

    try {

        if (!audioCtx) {

            audioCtx = new (window.AudioContext || window.webkitAudioContext)();

        }

        if (audioCtx.state === "suspended") {

            audioCtx.resume();

        }

    } catch (error) {

        console.error("Audio unlock error:", error);

    }

}

["click", "touchstart", "keydown"].forEach(eventName => {

    document.addEventListener(eventName, unlockAudio, { passive: true });

});

function playBeep() {

    if (!audioCtx || audioCtx.state !== "running") return;

    try {

        const t = audioCtx.currentTime;

        const oscillator = audioCtx.createOscillator();

        const gain = audioCtx.createGain();

        oscillator.type = "sine";

        // Two-tone "ding-dong".

        oscillator.frequency.setValueAtTime(880, t);

        oscillator.frequency.setValueAtTime(1175, t + 0.12);

        gain.gain.setValueAtTime(0.0001, t);

        gain.gain.exponentialRampToValueAtTime(0.25, t + 0.02);

        gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.35);

        oscillator.connect(gain).connect(audioCtx.destination);

        oscillator.start(t);

        oscillator.stop(t + 0.4);

    } catch (error) {

        console.error("Beep error:", error);

    }

}


/* ---------- Incoming message alert ---------- */

function notifyIncoming(message) {

    // Never notify for your own messages.

    if (!currentUser || message.sender === currentUser.name) return;

    // Only alert when the app is in the background.

    if (!document.hidden) return;

    // Sound + vibration work even if notifications are blocked.

    playBeep();

    if (navigator.vibrate) {

        navigator.vibrate([200, 100, 200]);

    }

    if (
        !("Notification" in window) ||
        Notification.permission !== "granted"
    ) return;

    const title = `🌙 New message from ${message.sender}`;

    const options = {
        body: message.content.slice(0, 120),
        tag: "galaxy-message",
        renotify: true,
        vibrate: [200, 100, 200],
        silent: false,
        icon: "icon-192.png",
        badge: "badge-72.png"
    };

    if (swRegistration) {

        swRegistration.showNotification(title, options);

    } else {

        new Notification(title, options);

    }

}

registerServiceWorker();

updateNotifyButton();


/* ---------- Read receipts (ticks) ---------- */

function setTicks(ticksElement, readAt) {

    ticksElement.textContent = readAt ? "✓✓" : "✓";

    ticksElement.classList.toggle("read", Boolean(readAt));

    ticksElement.title = readAt ? `Read ${formatTime(readAt)}` : "Sent";

    ticksElement.setAttribute("aria-label", readAt ? "Read" : "Sent");

}

// Called when a message we already show changed (for example it was read).

function applyReceipt(message) {

    const stored = messagesById.get(message.id);

    if (stored) stored.read_at = message.read_at;

    const entry = messageEls.get(message.id);

    if (entry && entry.ticks) setTicks(entry.ticks, message.read_at);

}

// Tell the server that everything from the other person was seen.

function markRead() {

    if (!currentUser || document.hidden) return;

    let hasUnread = false;

    for (const m of messagesById.values()) {

        if (m.sender !== currentUser.name && !m.read_at) {

            hasUnread = true;

            break;

        }

    }

    if (!hasUnread) return;

    clearTimeout(markReadTimer);

    markReadTimer = setTimeout(async () => {

        if (!currentUser || document.hidden) return;

        const { error } = await client.rpc("mark_messages_read");

        if (error) {

            console.error("Read receipt error:", error);

            return;

        }

        const now = new Date().toISOString();

        messagesById.forEach(m => {

            if (m.sender !== currentUser.name && !m.read_at) m.read_at = now;

        });

    }, 300);

}

window.addEventListener("focus", markRead);


/* ---------- Replying to a message ---------- */

function setReply(message, focusInput = true) {

    replyingTo = {
        id: message.id,
        sender: message.sender,
        content: message.content
    };

    replyBarSender.textContent =
        message.sender === currentUser.name ? "You" : message.sender;

    replyBarSnippet.textContent = message.content.slice(0, 100);

    replyBar.classList.remove("hidden");

    if (focusInput) messageInput.focus();

}

function cancelReply() {

    replyingTo = null;

    replyBar.classList.add("hidden");

}

replyCancel.addEventListener("mousedown", e => e.preventDefault());

replyCancel.addEventListener("click", () => {

    cancelReply();

    messageInput.focus();

});

messageInput.addEventListener("keydown", (event) => {

    if (event.key === "Escape" && replyingTo) cancelReply();

});

function jumpToMessage(id) {

    const entry = messageEls.get(id);

    if (!entry) return;

    entry.el.scrollIntoView({ block: "center", behavior: "smooth" });

    entry.el.classList.add("flash");

    setTimeout(() => entry.el.classList.remove("flash"), 1300);

}


/* =====================================
   9. DISPLAY MESSAGES
===================================== */

function addMessage(message) {

    // Logged out while a load was still running.

    if (!currentUser) return;

    // Prevent duplicate messages.

    if (renderedMessageIds.has(message.id)) {
        return;
    }

    renderedMessageIds.add(message.id);

    messagesById.set(message.id, message);

    const welcome = messagesBox.querySelector(".welcome-message");

    if (welcome) {
        welcome.remove();
    }

    const isMine = message.sender === currentUser.name;

    const messageElement = document.createElement("div");

    messageElement.className = `message ${isMine ? "mine" : "theirs"}`;

    // Header: sender name + reply button.

    const head = document.createElement("div");

    head.className = "message-head";

    const sender = document.createElement("div");

    sender.className = "sender";

    sender.textContent = message.sender;

    const replyButton = document.createElement("button");

    replyButton.type = "button";

    replyButton.className = "reply-button";

    replyButton.textContent = "↩";

    replyButton.title = "Reply";

    replyButton.setAttribute("aria-label", "Reply to this message");

    replyButton.addEventListener("mousedown", e => e.preventDefault());

    replyButton.addEventListener("click", () => setReply(message));

    head.append(sender, replyButton);

    messageElement.append(head);

    // Quoted message (if this is a reply).

    if (message.reply_to !== null && message.reply_to !== undefined) {

        const original = messagesById.get(message.reply_to);

        const quote = document.createElement("div");

        quote.className = "quote";

        const quoteSender = document.createElement("div");

        quoteSender.className = "quote-sender";

        quoteSender.textContent = original
            ? (original.sender === currentUser.name ? "You" : original.sender)
            : "";

        const quoteText = document.createElement("div");

        quoteText.className = "quote-text";

        quoteText.textContent = original
            ? original.content.slice(0, 120)
            : "Original message unavailable";

        quote.append(quoteSender, quoteText);

        if (original) {

            quote.classList.add("clickable");

            quote.addEventListener("click", () => jumpToMessage(message.reply_to));

        }

        messageElement.append(quote);

    }

    const content = document.createElement("div");

    content.className = "message-text";

    // textContent prevents HTML injection.

    content.textContent = message.content;

    // Footer: time + read ticks (only on your own messages).

    const timestamp = document.createElement("div");

    timestamp.className = "timestamp";

    const timeText = document.createElement("span");

    timeText.textContent = formatTime(message.created_at);

    timestamp.append(timeText);

    let ticks = null;

    if (isMine) {

        ticks = document.createElement("span");

        ticks.className = "ticks";

        setTicks(ticks, message.read_at);

        timestamp.append(ticks);

    }

    messageElement.append(content, timestamp);

    messageEls.set(message.id, { el: messageElement, ticks });

    messagesBox.appendChild(messageElement);

    messagesBox.scrollTop = messagesBox.scrollHeight;

}


/* =====================================
   10. LOAD + SYNC MESSAGE HISTORY
===================================== */

async function fetchRecentMessages() {

    return client
        .from("messages")
        .select("*")
        .order("created_at", { ascending: true })
        .limit(500);

}

async function loadMessages() {

    messagesBox.innerHTML = "";

    renderedMessageIds.clear();

    messagesById.clear();

    messageEls.clear();

    const { data, error } = await fetchRecentMessages();

    if (error) {

        console.error("Message loading error:", error);

        messagesBox.textContent = "Unable to load messages. Please refresh.";

        return false;

    }

    if (!data || data.length === 0) {

        messagesBox.innerHTML = `
            <div class="welcome-message">
                <div class="welcome-icon">✨</div>
                <h3>Welcome to our universe</h3>
                <p>Every conversation starts somewhere.</p>
            </div>
        `;

        return true;

    }

    data.forEach(addMessage);

    return true;

}

// Fetches again WITHOUT clearing the screen; addMessage skips
// anything already shown, so only missed messages are added.

async function syncMessages() {

    if (!currentUser) return;

    const { data, error } = await fetchRecentMessages();

    if (error) {

        console.error("Sync error:", error);

        return;

    }

    (data || []).forEach(m => {

        // Already shown: just refresh its read status.

        if (renderedMessageIds.has(m.id)) applyReceipt(m);

        else addMessage(m);

    });

    markRead();

}

// Catch up after the app was in the background or offline.

document.addEventListener("visibilitychange", () => {

    if (!document.hidden && currentUser) syncMessages();

});

window.addEventListener("online", () => {

    if (currentUser) syncMessages();

});


/* =====================================
   11. REAL-TIME MESSAGING
===================================== */

function subscribeToMessages() {

    if (chatChannel) {

        client.removeChannel(chatChannel);

        chatChannel = null;

    }

    hasSubscribedBefore = false;

    chatChannel = client

        .channel("private-galaxy-chat")

        .on(
            "postgres_changes",

            {
                event: "INSERT",
                schema: "public",
                table: "messages"
            },

            (payload) => {

                if (!currentUser) return;

                const isNew = !renderedMessageIds.has(payload.new.id);

                addMessage(payload.new);

                if (isNew) {

                    notifyIncoming(payload.new);

                    if (payload.new.sender !== currentUser.name) markRead();

                }

            }
        )

        .on(
            "postgres_changes",

            {
                event: "UPDATE",
                schema: "public",
                table: "messages"
            },

            (payload) => {

                if (!currentUser) return;

                applyReceipt(payload.new);

            }
        )

        .subscribe((status) => {

            console.log("Realtime status:", status);

            if (status === "SUBSCRIBED") {

                // Re-connected after a drop: fetch what was missed.

                if (hasSubscribedBefore) syncMessages();

                hasSubscribedBefore = true;

            }

            if (status === "CHANNEL_ERROR") {

                console.error("Realtime connection failed.");

            }

        });

}


/* =====================================
   12. START CHAT
===================================== */

async function startChat(user) {

    const email = user.email?.toLowerCase();

    if (!email || !participants[email]) {

        await client.auth.signOut();

        currentUser = null;

        showLogin();

        return;

    }

    currentUser = {
        email: email,
        name: participants[email]
    };

    showChat();

    updateNotifyButton();

    // Subscribe first, then load history, so nothing sent in
    // between is lost (duplicates are ignored by message id).

    subscribeToMessages();

    await loadMessages();

    markRead();

}


/* =====================================
   13. LOGIN
===================================== */

loginForm.addEventListener("submit", async (event) => {

    event.preventDefault();

    const email = document.getElementById("identity").value;

    const password = document.getElementById("password").value;

    loginButton.disabled = true;

    loginButton.textContent = "Entering Galaxy...";

    loginError.textContent = "";

    // Unlock sound and ask for notification permission during the tap.

    unlockAudio();

    requestNotificationPermission();

    try {

        const { data, error } = await client.auth.signInWithPassword({
            email,
            password
        });

        if (error) {

            loginError.textContent = "Incorrect email or password.";

            return;

        }

        document.getElementById("password").value = "";

        await startChat(data.user);

    } catch (error) {

        console.error(error);

        loginError.textContent = "Something went wrong. Please try again.";

    } finally {

        loginButton.disabled = false;

        loginButton.textContent = "Enter the Galaxy ✨";

    }

});


/* =====================================
   14. SEND MESSAGE
===================================== */

// Tapping Send must not steal focus from the input,
// otherwise the mobile keyboard closes and reopens.

sendButton.addEventListener("mousedown", e => e.preventDefault());

sendButton.addEventListener("pointerdown", e => e.preventDefault());

// Enter sends the message.

messageInput.addEventListener("keydown", (event) => {

    if (
        event.key === "Enter" &&
        !event.shiftKey &&
        !event.isComposing
    ) {

        event.preventDefault();

        messageForm.requestSubmit();

    }

});

messageForm.addEventListener("submit", async (event) => {

    event.preventDefault();

    if (!currentUser || isSending) return;

    const content = messageInput.value.trim();

    if (!content || content.length > 5000) return;

    isSending = true;

    // Clear and refocus immediately (inside the tap) so the keyboard stays up.

    messageInput.value = "";

    messageInput.focus({ preventScroll: true });

    const replyTo = replyingTo;

    const row = {
        sender: currentUser.name,
        content: content
    };

    // Only sent when replying, so normal messages work even before the SQL update.

    if (replyTo) row.reply_to = replyTo.id;

    cancelReply();

    try {

        const { error } = await client

            .from("messages")

            .insert(row);

        if (error) {

            console.error("Sending error:", error);

            if (replyTo && !replyingTo) setReply(replyTo, false);

            // Restore the text so nothing is lost.

            if (!messageInput.value) messageInput.value = content;

            alert("Message could not be sent. Please try again.");

        }

    } catch (error) {

        console.error(error);

        if (!messageInput.value) messageInput.value = content;

        alert("Something went wrong while sending.");

    } finally {

        isSending = false;

    }

});


/* =====================================
   15. LOGOUT
===================================== */

document.getElementById("logoutButton")

    .addEventListener("click", async () => {

        const oldChannel = chatChannel;

        chatChannel = null;

        currentUser = null;

        renderedMessageIds.clear();

        messagesById.clear();

        messageEls.clear();

        cancelReply();

        if (oldChannel) {

            await client.removeChannel(oldChannel);

        }

        const { error } = await client.auth.signOut();

        if (error) {

            console.error("Logout error:", error);

        }

        messagesBox.innerHTML = "";

        showLogin();

    });


/* =====================================
   16. RESTORE LOGIN SESSION
===================================== */

async function initialize() {

    showLogin();

    const { data, error } = await client.auth.getSession();

    if (error) {

        console.error("Session error:", error);

        return;

    }

    if (data.session) {

        await startChat(data.session.user);

    }

}

initialize();
