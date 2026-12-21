update storage.buckets set allowed_mime_types = array_append(allowed_mime_types,'video/quicktime') where id='nex-stories' and not ('video/quicktime'=any(allowed_mime_types));
