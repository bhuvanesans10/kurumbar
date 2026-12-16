import 'dart:convert';

import 'package:flutter/widgets.dart';

/// Normalizes image paths returned by the backend API or local seed data
/// into valid Flutter asset paths, HTTP(S) URLs, or base64 data URIs.
String resolveCommunityImagePath(
  String? rawPath, {
  required String fallbackAsset,
}) {
  final trimmed = rawPath?.trim() ?? '';
  if (trimmed.isEmpty) {
    return fallbackAsset;
  }
  if (trimmed.startsWith('data:image/') && trimmed.contains(';base64,')) {
    return trimmed;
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

/// Returns a safe [ImageProvider] for assets, network URLs, and base64 data URIs.
ImageProvider buildCommunityImageProvider(
  String? rawPath, {
  required String fallbackAsset,
}) {
  final resolved = resolveCommunityImagePath(
    rawPath,
    fallbackAsset: fallbackAsset,
  );
  if (resolved.startsWith('data:image/') && resolved.contains(';base64,')) {
    try {
      final base64Part = resolved.split(';base64,').last;
      final bytes = base64Decode(base64Part);
      if (bytes.isNotEmpty) {
        return MemoryImage(bytes);
      }
    } catch (_) {
      return AssetImage(fallbackAsset);
    }
  }
  if (resolved.startsWith('http://') || resolved.startsWith('https://')) {
    return NetworkImage(resolved);
  }
  return AssetImage(resolved);
}
