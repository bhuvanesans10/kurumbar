import 'package:flutter/widgets.dart';

/// Normalizes image paths returned by the backend API or local seed data
/// into valid Flutter asset paths or HTTP(S) URLs.
String resolveCommunityImagePath(
  String? rawPath, {
  required String fallbackAsset,
}) {
  final trimmed = rawPath?.trim() ?? '';
  if (trimmed.isEmpty) {
    return fallbackAsset;
  }
  if (trimmed.startsWith('http://') || trimmed.startsWith('https://')) {
    return trimmed;
  }
  if (trimmed.startsWith('assets/')) {
    return trimmed;
  }
  if (trimmed.startsWith('/images/')) {
    return 'assets$trimmed';
  }
  if (trimmed.startsWith('images/')) {
    return 'assets/$trimmed';
  }
  return fallbackAsset;
}

/// Returns a safe [ImageProvider] for any resolved community image path.
ImageProvider buildCommunityImageProvider(
  String? rawPath, {
  required String fallbackAsset,
}) {
  final resolved = resolveCommunityImagePath(rawPath, fallbackAsset: fallbackAsset);
  if (resolved.startsWith('http://') || resolved.startsWith('https://')) {
    return NetworkImage(resolved);
  }
  return AssetImage(resolved);
}
