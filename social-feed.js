const MAX_ATTACHMENT_BYTES = 20 * 1024 * 1024;
const ALLOWED_ATTACHMENT_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/gif",
  "image/webp",
  "video/mp4",
  "video/webm",
  "video/quicktime",
]);
const STARTER_POSTS = [
  {
    text: "Damaged road signs near the community entrance should be checked.",
    translationKey: "starterRoadConcern",
  },
  {
    text: "Barangay clean-up activity this Saturday morning.",
    translationKey: "starterCleanupEvent",
  },
  {
    text: "Flooding is blocking the narrow road near the plaza.",
    translationKey: "starterFloodConcern",
  },
  {
    text: "Community health check-up at the barangay hall.",
    translationKey: "starterHealthEvent",
  },
];

const feedPosts = new WeakMap();

document.querySelectorAll(".social-feed").forEach(initializeFeed);

document.addEventListener("klpc-language-change", () => {
  document.querySelectorAll(".feed-posts").forEach((feed) => {
    const posts = feedPosts.get(feed);
    if (posts) renderPosts(feed, posts);
  });
});

async function initializeFeed(feedContainer) {
  const feed = feedContainer.querySelector(".feed-posts");
  const composer = feedContainer.querySelector(".social-composer");
  if (!feed) return;

  try {
    renderPosts(feed, await readPosts());
  } catch (error) {
    showFeedError(feed, error);
  }

  if (composer) {
    const attachmentInput = composer.elements.attachment;

    attachmentInput.addEventListener("change", () => {
      const file = attachmentInput.files[0];
      if (!file) {
        clearAttachmentPreview(attachmentInput);
        return;
      }

      const error = validateAttachment(file);
      if (error) {
        attachmentInput.value = "";
        clearAttachmentPreview(attachmentInput);
        showComposerStatus(composer, error);
        return;
      }

      showComposerStatus(composer, "");
      renderAttachmentPreview(composer, file);
    });

    composer.addEventListener("click", (event) => {
      if (!event.target.closest(".attachment-remove")) return;
      attachmentInput.value = "";
      clearAttachmentPreview(attachmentInput);
      showComposerStatus(composer, "");
    });

    composer.addEventListener("submit", async (event) => {
      event.preventDefault();
      const text = composer.elements.post.value.trim();
      const file = attachmentInput.files[0] || null;

      if (!text && !file) {
        showComposerStatus(composer, translate("postRequired"));
        return;
      }

      if (file) {
        const error = validateAttachment(file);
        if (error) {
          showComposerStatus(composer, error);
          return;
        }
      }

      try {
        const user = await getCurrentUser();
        if (!user) {
          showComposerStatus(composer, translate("authRequiredPost"));
          return;
        }

        const formData = new FormData();
        formData.set("text", text);
        formData.set("category", composer.elements.category.value);
        if (file) formData.set("attachment", file);
        const result = await window.klpcApi.request("posts", {
          method: "POST",
          body: formData,
        });

        renderPosts(feed, normalizePosts(result.posts));
        composer.elements.post.value = "";
        attachmentInput.value = "";
        clearAttachmentPreview(attachmentInput);
        showComposerStatus(composer, "");
      } catch (error) {
        showComposerStatus(composer, error.message);
      }
    });
  }

  feed.addEventListener("click", async (event) => {
    const button = event.target.closest(".reaction-button");
    if (!button) return;

    try {
      const user = await getCurrentUser();
      if (!user) {
        const status = feedContainer.querySelector(".feed-status");
        if (status) status.textContent = translate("authRequiredReact");
        return;
      }

      const post = (feedPosts.get(feed) || []).find((item) => item.id === button.dataset.postId);
      if (!post) return;

      const result = await window.klpcApi.request("reaction", {
        method: "POST",
        body: { post_id: post.id, reacted: !post.reactedByMe },
      });
      renderPosts(feed, normalizePosts(result.posts));
    } catch (error) {
      showFeedError(feed, error);
    }
  });
}

async function readPosts() {
  const result = await window.klpcApi.request("posts");
  return normalizePosts(result.posts);
}

function normalizePosts(posts) {
  return posts.map((post) => ({
    id: String(post.id),
    category: post.category,
    text: post.text,
    translationKey: post.translation_key,
    author: post.author,
    createdAt: post.created_at,
    reactionCount: Number(post.reaction_count || 0),
    reactedByMe: Boolean(post.reacted_by_me),
    attachmentPath: post.attachment_url,
    attachmentName: post.attachment_name,
    attachmentType: post.attachment_type,
  }));
}

function renderPosts(feed, posts) {
  feedPosts.set(feed, posts);
  const articles = posts.map(createPostElement);
  if (articles.length === 0) {
    const emptyMessage = document.createElement("p");
    emptyMessage.className = "feed-empty";
    emptyMessage.textContent = translate("feedEmpty");
    feed.replaceChildren(emptyMessage);
    return;
  }

  feed.replaceChildren(...articles);
  posts.forEach((post, index) => {
    if (post.attachmentPath) loadPostAttachment(articles[index], post);
  });
}

function createPostElement(post) {
  const article = document.createElement("article");
  article.className = "feed-post";

  const category = document.createElement("strong");
  category.textContent = translateCategory(post.category);

  const meta = document.createElement("div");
  meta.className = "feed-post-meta";
  const date = post.createdAt ? new Date(post.createdAt) : null;
  const locale = window.klpcCurrentLanguage?.() === "fil" ? "fil-PH" : "en-PH";
  const timeLabel = date && !Number.isNaN(date.getTime())
    ? date.toLocaleString(locale)
    : "Recently";
  meta.textContent = `${post.author || translate("communityMember")} · ${timeLabel}`;

  const message = document.createElement("p");
  message.textContent = localizedPostText(post);
  message.hidden = !post.text;

  const actions = document.createElement("div");
  actions.className = "feed-post-actions";
  const reactButton = document.createElement("button");
  reactButton.type = "button";
  reactButton.className = "reaction-button";
  reactButton.dataset.postId = post.id;
  reactButton.setAttribute("aria-pressed", String(post.reactedByMe));
  reactButton.setAttribute(
    "aria-label",
    `${translate(post.reactedByMe ? "removeSupport" : "supportPost")}. ${post.reactionCount} ${translate("supports")}`,
  );
  const icon = document.createElement("span");
  icon.setAttribute("aria-hidden", "true");
  icon.textContent = post.reactedByMe ? "♥" : "♡";
  const count = document.createElement("span");
  count.textContent = `${post.reactionCount} ${translate(post.reactionCount === 1 ? "support" : "supports")}`;
  reactButton.append(icon, count);
  actions.append(reactButton);

  article.append(category, meta, message, actions);
  return article;
}

function loadPostAttachment(article, post) {
  const isVideo = post.attachmentType?.startsWith("video/");
  const media = document.createElement(isVideo ? "video" : "img");
  media.className = "feed-attachment-media";
  media.src = post.attachmentPath;
  if (media instanceof HTMLVideoElement) {
    media.controls = true;
    media.preload = "metadata";
  } else {
    media.alt = post.attachmentName || translate("attachMedia");
  }

  const wrapper = document.createElement("div");
  wrapper.className = "feed-attachment";
  wrapper.append(media);
  article.querySelector(".feed-post-actions").before(wrapper);
}

function validateAttachment(file) {
  if (!ALLOWED_ATTACHMENT_TYPES.has(file.type)) {
    return translate("invalidAttachment");
  }
  if (file.size > MAX_ATTACHMENT_BYTES) {
    return translate("attachmentTooLarge").replace("{limit}", "20");
  }
  return "";
}

function renderAttachmentPreview(composer, file) {
  const input = composer.elements.attachment;
  const preview = composer.querySelector(".attachment-preview");
  clearAttachmentPreview(input);

  const url = URL.createObjectURL(file);
  input.dataset.previewUrl = url;
  const media = document.createElement(file.type.startsWith("video/") ? "video" : "img");
  media.src = url;
  if (media instanceof HTMLVideoElement) {
    media.controls = true;
    media.preload = "metadata";
  } else {
    media.alt = file.name;
  }

  const name = document.createElement("span");
  name.className = "attachment-preview-name";
  name.textContent = file.name;
  const remove = document.createElement("button");
  remove.type = "button";
  remove.className = "attachment-remove";
  remove.textContent = translate("removeAttachment");
  preview.replaceChildren(media, name, remove);
  preview.hidden = false;
}

function clearAttachmentPreview(input) {
  if (input.dataset.previewUrl) {
    URL.revokeObjectURL(input.dataset.previewUrl);
    delete input.dataset.previewUrl;
  }
  const preview = input.form.querySelector(".attachment-preview");
  preview.replaceChildren();
  preview.hidden = true;
}

function showComposerStatus(composer, message) {
  composer.querySelector(".feed-status").textContent = message;
}

function translateCategory(category) {
  const keys = {
    Concern: "categoryConcern",
    Event: "categoryEvent",
    Update: "categoryUpdate",
  };
  return translate(keys[category] || "categoryUpdate");
}

function localizedPostText(post) {
  if (post.translationKey) return translate(post.translationKey);
  const starter = STARTER_POSTS.find((item) => item.text === post.text);
  return starter ? translate(starter.translationKey) : post.text || "";
}

async function getCurrentUser() {
  return window.klpcApi.getCurrentUser();
}

function translate(key) {
  return window.klpcTranslate ? window.klpcTranslate(key) : key;
}

function showFeedError(feed, error) {
  console.error("Community feed error:", error);
  feed.replaceChildren();
  const message = document.createElement("p");
  message.className = "feed-empty";
  message.textContent = `${translate("feedError")} ${error.message}`;
  feed.append(message);
}
