import dotenv from 'dotenv';
import path from 'path';
dotenv.config({ path: path.join(__dirname, '../.env') });

import { supabase } from './supabase';

async function configureBucket() {
  console.log('Connecting to Supabase Storage...');
  
  console.log('Attempting to update bucket "content-files" to public: true...');
  const { data: updateData, error: updateError } = await supabase
    .storage
    .updateBucket('content-files', {
      public: true,
      fileSizeLimit: 52428800, // 50MB
    });

  if (updateError) {
    console.error('Failed to update bucket to public:', updateError.message);
    
    // If it doesn't exist, let's try creating it
    if (updateError.message.includes('not found') || updateError.message.includes('does not exist')) {
      console.log('Bucket does not exist. Creating a new public bucket "content-files"...');
      const { data: createData, error: createError } = await supabase
        .storage
        .createBucket('content-files', {
          public: true
        });
        
      if (createError) {
        console.error('Failed to create bucket:', createError.message);
      } else {
        console.log('Successfully created public bucket "content-files"!', createData);
      }
    }
  } else {
    console.log('Successfully updated bucket "content-files" to public: true!', updateData);
  }
}

configureBucket();
