export type CloudinaryResourceType = "image" | "video";

export interface SignedCloudinaryUpload {
  cloudName: string;
  apiKey: string;
  resourceType: CloudinaryResourceType;
  signature: string;
  params: {
    timestamp: number;
    upload_preset: string;
    public_id: string;
    overwrite: "false";
  };
}

export interface CloudinaryAsset {
  asset_id: string;
  public_id: string;
  resource_type: CloudinaryResourceType;
  secure_url: string;
  bytes: number;
  format: string;
  width?: number;
  height?: number;
  duration?: number;
}
