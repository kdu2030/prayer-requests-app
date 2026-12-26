import { File } from "expo-file-system";
import { PathObject } from "path-browserify";

import { ContentType } from "../constants/file-constants";

export const validateFileSizeFromFilePath = async (
  filePath: string | undefined,
  maxFileSizeBytes: number,
) => {
  if (!filePath) {
    return true;
  }
  const file = new File(filePath);

  if (!file.exists) {
    return true;
  }

  return file.size < maxFileSizeBytes;
};

export const getContentType = (fileInfo: PathObject): ContentType => {
  const normalizedExtension = fileInfo.ext.toLocaleUpperCase().replace(".", "");

  switch (normalizedExtension) {
    case "JPG":
    case "JPEG":
      return ContentType.ImageJpeg;
    case "PNG":
      return ContentType.ImagePng;
    default:
      return ContentType.ApplicationText;
  }
};
