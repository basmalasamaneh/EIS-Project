import { getAuthToken } from '../storage/storage';
import { getBackendUrl } from './mobileBackendApi';

export async function uploadFacePhoto({
  userId,
  imageUri,
}: {
  userId: string | number;
  imageUri: string;
}): Promise<{ success: boolean; message: string; photoUrl?: string; faceDetected?: boolean; faceVerified?: boolean; error?: string }> {
  const backendUrl = getBackendUrl();
  const token = await getAuthToken();

  const formData = new FormData();
  formData.append('userId', String(userId));

  const filename = imageUri.split('/').pop() || 'face_photo.jpg';
  const match = /\.(\w+)$/.exec(filename);
  const type = match ? `image/${match[1] === 'jpg' ? 'jpeg' : match[1]}` : 'image/jpeg';

  formData.append('photo', {
    uri: imageUri,
    name: filename,
    type,
  } as any);

  try {
    const response = await fetch(`${backendUrl}/mobile/register/face-photo`, {
      method: 'POST',
      body: formData,
      headers: {
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
    });

    const data = await response.json();
    if (!response.ok) {
      throw new Error(data.message || 'Error uploading photo');
    }
    return data;
  } catch (error) {
    if (error instanceof Error) {
      throw error;
    }
    throw new Error('An unknown error occurred during face upload.');
  }
}
