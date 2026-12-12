import { http } from '../lib/http';

export const uploadService = {
  // FormData lets the browser send the file as multipart/form-data.
  image: (file: File) => {
    const form = new FormData();
    form.append('image', file);
    return http.post<{ data: { url: string } }>('/uploads', form).then((r) => r.data.data.url);
  },
};
