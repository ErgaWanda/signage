import Swal from 'sweetalert2';

/**
 * Custom SweetAlert2 helper for Signage Dashboard.
 * Clean modern dialogs without default browser alert/confirm popups.
 */

export const confirmDelete = async (
  title = 'Apakah Anda yakin?',
  text = 'Data yang dihapus tidak dapat dikembalikan!'
): Promise<boolean> => {
  const result = await Swal.fire({
    title,
    text,
    icon: 'warning',
    showCancelButton: true,
    confirmButtonColor: '#ef4444',
    cancelButtonColor: '#71717a',
    confirmButtonText: 'Ya, Hapus!',
    cancelButtonText: 'Batal',
    reverseButtons: true,
    customClass: {
      popup: 'swal2-shadcn-popup',
      confirmButton: 'btn btn-danger',
      cancelButton: 'btn btn-secondary',
    },
  });
  return result.isConfirmed;
};

export const confirmAction = async (
  title: string,
  text: string,
  confirmButtonText = 'Ya, Lanjutkan'
): Promise<boolean> => {
  const result = await Swal.fire({
    title,
    text,
    icon: 'question',
    showCancelButton: true,
    confirmButtonColor: '#09090b',
    cancelButtonColor: '#71717a',
    confirmButtonText,
    cancelButtonText: 'Batal',
    reverseButtons: true,
  });
  return result.isConfirmed;
};

export const showSuccess = (title: string, text?: string) => {
  return Swal.fire({
    icon: 'success',
    title,
    text,
    timer: 2000,
    showConfirmButton: false,
    toast: true,
    position: 'top-end',
  });
};

export const showError = (title: string, text?: string) => {
  return Swal.fire({
    icon: 'error',
    title,
    text,
    confirmButtonColor: '#09090b',
  });
};
