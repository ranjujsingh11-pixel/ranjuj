// 1. SUPABASE CONFIGURATION (Replace these two with your actual Supabase keys)
const SUPABASE_URL = 'https://dqmaoyhdcjjckrkuklrq.supabase.co/rest/v1/';
const SUPABASE_ANON_KEY = 'sb_publishable_VdQFqQE65Jfsk8lyi1MeBw_pnaX4aio';

// Initialize Supabase
const supabaseClient = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

// DOM Elements
const uploadForm = document.getElementById('uploadForm');
const photoInput = document.getElementById('photoInput');
const imagePreview = document.getElementById('imagePreview');
const uploadPrompt = document.getElementById('uploadPrompt');
const submitBtn = document.getElementById('submitBtn');
const btnText = document.getElementById('btnText');
const btnLoader = document.getElementById('btnLoader');
const statusMessage = document.getElementById('statusMessage');

// Show image preview when a user selects a photo
photoInput.addEventListener('change', (e) => {
    const file = e.target.files[0];
    if (file) {
        const reader = new FileReader();
        reader.onload = (event) => {
            imagePreview.src = event.target.result;
            imagePreview.classList.remove('hidden');
            uploadPrompt.classList.add('hidden');
        };
        reader.readAsDataURL(file);
    }
});

// Handle Form Submission
uploadForm.addEventListener('submit', async (e) => {
    e.preventDefault();

    const email = document.getElementById('userEmail').value.trim();
    const note = document.getElementById('userNote').value.trim();
    const file = photoInput.files[0];

    if (!file) {
        showStatus('Please select a photo first.', 'error');
        return;
    }

    // Check if keys are still placeholders
    if (SUPABASE_URL === 'YOUR_SUPABASE_PROJECT_URL') {
        showStatus('Setup incomplete: Add your Supabase URL and Key in script.js!', 'error');
        return;
    }

    setLoading(true);
    statusMessage.classList.add('hidden');

    try {
        // Create a unique filename so files don't overwrite each other
        const fileExt = file.name.split('.').pop();
        const fileName = `${Date.now()}_${Math.random().toString(36).substring(2, 8)}.${fileExt}`;

        // Step 1: Upload photo to Supabase Storage bucket named 'photos'
        const { data: uploadData, error: uploadError } = await supabaseClient
            .storage
            .from('photos')
            .upload(fileName, file);

        if (uploadError) throw uploadError;

        // Step 2: Get the public URL of the uploaded photo
        const { data: urlData } = supabaseClient
            .storage
            .from('photos')
            .getPublicUrl(fileName);

        const publicPhotoUrl = urlData.publicUrl;

        // Step 3: Save Email, Note, and Photo URL to Supabase Database table 'submissions'
        const { error: dbError } = await supabaseClient
            .from('submissions')
            .insert([
                {
                    email: email,
                    note: note,
                    photo_url: publicPhotoUrl
                }
            ]);

        if (dbError) throw dbError;

        // Success!
        showStatus('Photo sent successfully! Thank you.', 'success');
        uploadForm.reset();
        imagePreview.classList.add('hidden');
        uploadPrompt.classList.remove('hidden');

    } catch (error) {
        console.error('Upload error:', error);
        showStatus(`Error: ${error.message}`, 'error');
    } finally {
        setLoading(false);
    }
});

function setLoading(isLoading) {
    submitBtn.disabled = isLoading;
    if (isLoading) {
        btnText.textContent = 'Uploading...';
        btnLoader.classList.remove('hidden');
    } else {
        btnText.textContent = 'Upload Photo';
        btnLoader.classList.add('hidden');
    }
}

function showStatus(message, type) {
    statusMessage.textContent = message;
    statusMessage.className = `status ${type}`;
    statusMessage.classList.remove('hidden');
}
