import { reactive } from 'vue';

export const PATHS = {
    api:      '/api/api.php',
    upload:   '/api/upload.php',
    history:  '/api/history.php',
    stream:   '/api/stream.php',
    title:    '/api/title.php',
    share:    '/api/share.php',
    fcmToken: '/api/fcm_token.php',
};

export const MODELS = reactive({});
export const UPLOAD_LIMITS = reactive({ imageBytes: 2 * 1024 * 1024 });

export async function loadModels() {
    try {
        const res = await fetch('/api/models.php');
        if (res.ok) {
            const data = await res.json();
            if (Number.isFinite(data.max_image_bytes) && data.max_image_bytes > 0) {
                UPLOAD_LIMITS.imageBytes = data.max_image_bytes;
            }
            Object.keys(MODELS).forEach(k => delete MODELS[k]);
            data.models.forEach(m => {
                MODELS[m.key_name] = {
                    label: m.display_name,
                    cls: m.color_class,
                    indicatorText: m.display_name,
                    typeSpeed: 2,
                    isStream: m.is_stream == 1,
                    supportsFiles: m.supports_files == 1,
                    supportsImageInput: m.supports_image_input === true,
                    description: m.description
                };
            });
        }
    } catch (e) {
        console.error('Failed to load models:', e);
    }
}

// STREAM_MODELS are now determined dynamically via isStream property.
// Keeping this empty array for backward compatibility if it's imported somewhere, but it's deprecated.
export const STREAM_MODELS = [];

export const NVL_MODELS = [
    'imagine', 'nebula_lite', 'lyria', 'lyria_lite', 'imagine_gemini'
];

// Режимы ответа временно скрыты: сначала решить, нужны ли они рядом с агентом и скиллами
export const MODES_ENABLED = false;

export const state = reactive({
    model:              localStorage.getItem('selectedModel') || 'rigel',
    useSearch:          Number(localStorage.getItem('searchActive')) === 1 ? (Number(localStorage.getItem('defaultSearchMode')) || 3) : 0,
    defaultSearchMode:  Number(localStorage.getItem('defaultSearchMode')) || 3,
    useAgent:           true,
    useGeminiSearch:    false,
    chatId:             null,
    oldChatId:          null,
    messages:           [],
    isLoading:          false,
    attachedFiles:      [],
    currentProject:     null,
    currentProjectName: '',
    isTemp:             false,
    temperature:        0.7,
    currentMode:        0,
    toasts:             [],
    notificationsEnabled: true,
});

let toastIdCounter = 0;
export function addToast(message, type = 'info', duration = 3000) {
    if (type !== 'error' && state.notificationsEnabled === false) return;
    
    if (type === 'error') duration = 5000;
    
    const id = toastIdCounter++;
    state.toasts.push({ id, message, type, duration });
    
    // Log to DB
    fetch('/api/notifications.php', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message, type })
    }).catch(e => console.error('Failed to log notification', e));
}
