package io.github.dielzsteven.boardsolver;

import android.Manifest;
import android.app.Activity;
import android.content.ContentResolver;
import android.content.ContentUris;
import android.content.Intent;
import android.content.pm.ApplicationInfo;
import android.content.pm.PackageManager;
import android.database.ContentObserver;
import android.database.Cursor;
import android.graphics.Bitmap;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.provider.MediaStore;
import android.provider.Settings;
import android.util.Size;
import android.webkit.JavascriptInterface;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.util.Collections;
import org.json.JSONArray;
import org.json.JSONObject;

/**
 * Shows Board Solver from the copy inside the app, and gives it the newest screenshots.
 * It asks Android's own picture index for the newest few, so the size of the Screenshots folder doesn't matter.
 * The app has no internet permission, and every address that isn't one of its own files is refused.
 */
public class MainActivity extends Activity {
  static final String HOST = "boardsolver.app", HOME = "https://" + HOST + "/index.html";
  static final int ASK = 1, PICK = 2;
  static final String[] GAMES = {"com.zynga.words3", "com.zynga.words"};
  private WebView web;
  private ValueCallback<Uri[]> picking;
  private volatile Uri shared;
  private volatile String sharedPath = "";
  private int sharedNo = 0;
  private boolean showing = false, loaded = false;
  private final Handler ui = new Handler(Looper.getMainLooper());
  private final Runnable look = () -> { if (showing && loaded) js("window.boardApp&&boardApp.look()"); };
  // a screenshot saved while the app is open
  private final ContentObserver saved = new ContentObserver(ui) {
    @Override public void onChange(boolean self) { ui.removeCallbacks(look); ui.postDelayed(look, 400); }
  };

  @Override protected void onCreate(Bundle state) {
    super.onCreate(state);
    take(state == null ? getIntent() : null);
    open();
  }

  private void open() {
    loaded = false;
    web = new WebView(this);
    if ((getApplicationInfo().flags & ApplicationInfo.FLAG_DEBUGGABLE) != 0) WebView.setWebContentsDebuggingEnabled(true);
    WebSettings s = web.getSettings();
    s.setJavaScriptEnabled(true);
    s.setDomStorageEnabled(true);
    s.setAllowFileAccess(false);
    s.setAllowContentAccess(false);
    web.setBackgroundColor(getColor(R.color.ground));
    web.addJavascriptInterface(new Bridge(), "BoardApp");
    web.setWebViewClient(new WebViewClient() {
      @Override public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) { return answer(r.getUrl()); }
      // links to other places (the feedback email, other websites) open in the phone's own apps, not inside this one
      @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
        Uri u = r.getUrl();
        if (HOST.equals(u.getHost())) return false;
        try { startActivity(new Intent(Intent.ACTION_VIEW, u)); } catch (Exception e) { }
        return true;
      }
      @Override public void onPageFinished(WebView v, String url) { loaded = true; }
      // Android can stop the page to free memory. Start it again instead of closing the app
      @Override public boolean onRenderProcessGone(WebView v, RenderProcessGoneDetail d) { v.destroy(); open(); return true; }
    });
    web.setWebChromeClient(new WebChromeClient() {
      @Override public boolean onShowFileChooser(WebView v, ValueCallback<Uri[]> cb, FileChooserParams p) {
        if (picking != null) picking.onReceiveValue(null);
        picking = cb;
        try { startActivityForResult(p.createIntent(), PICK); return true; } catch (Exception e) { picking = null; return false; }
      }
    });
    setContentView(web);
    web.loadUrl(HOME);
  }

  private void js(String code) { if (web != null) web.evaluateJavascript(code, null); }

  @Override protected void onResume() {
    super.onResume();
    showing = true;
    web.onResume();
    getContentResolver().registerContentObserver(MediaStore.Images.Media.EXTERNAL_CONTENT_URI, true, saved);
    ui.post(look);
  }

  @Override protected void onPause() {
    showing = false;
    ui.removeCallbacks(look);
    getContentResolver().unregisterContentObserver(saved);
    web.onPause();
    super.onPause();
  }

  @Override protected void onDestroy() { if (web != null) web.destroy(); super.onDestroy(); }

  @Override protected void onNewIntent(Intent i) { super.onNewIntent(i); setIntent(i); take(i); }

  @Override public void onBackPressed() {
    web.evaluateJavascript("!!(window.boardApp&&boardApp.back())", v -> { if (!"true".equals(v)) moveTaskToBack(true); });
  }

  @Override public void onRequestPermissionsResult(int code, String[] p, int[] r) { ui.post(look); }

  @Override protected void onActivityResult(int code, int result, Intent data) {
    if (code != PICK || picking == null) return;
    picking.onReceiveValue(WebChromeClient.FileChooserParams.parseResult(result, data));
    picking = null;
  }

  // a picture sent from another app's Share menu
  @SuppressWarnings("deprecation")
  private void take(Intent i) {
    if (i == null || !Intent.ACTION_SEND.equals(i.getAction())) return;
    Uri u = i.getParcelableExtra(Intent.EXTRA_STREAM);
    if (u == null || !ContentResolver.SCHEME_CONTENT.equals(u.getScheme())) return;
    shared = u;
    sharedPath = "shared/" + (++sharedNo);
  }

  private boolean has(String permission) { return checkSelfPermission(permission) == PackageManager.PERMISSION_GRANTED; }

  private String access() {
    if (Build.VERSION.SDK_INT < 33) return has(Manifest.permission.READ_EXTERNAL_STORAGE) ? "full" : "none";
    if (has(Manifest.permission.READ_MEDIA_IMAGES)) return "full";
    return Build.VERSION.SDK_INT >= 34 && has("android.permission.READ_MEDIA_VISUAL_USER_SELECTED") ? "part" : "none";
  }

  /** What the page can ask the app to do. */
  private class Bridge {
    @JavascriptInterface public String access() { return MainActivity.this.access(); }

    @JavascriptInterface public void ask() {
      ui.post(() -> {
        boolean asked = getPreferences(0).getBoolean("asked", false);
        String main = Build.VERSION.SDK_INT < 33 ? Manifest.permission.READ_EXTERNAL_STORAGE : Manifest.permission.READ_MEDIA_IMAGES;
        // refused before, or only some photos allowed: Android won't ask again, so open this app's settings
        if (asked && (!shouldShowRequestPermissionRationale(main) || "part".equals(MainActivity.this.access()))) {
          startActivity(new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.fromParts("package", getPackageName(), null)));
          return;
        }
        getPreferences(0).edit().putBoolean("asked", true).apply();
        requestPermissions(Build.VERSION.SDK_INT >= 34 ? new String[] {main, "android.permission.READ_MEDIA_VISUAL_USER_SELECTED"} : new String[] {main}, ASK);
      });
    }

    /** The newest screenshots: id, and when it was taken. */
    @JavascriptInterface public String recent(int n) {
      JSONArray out = new JSONArray();
      if (!"full".equals(MainActivity.this.access())) return out.toString();
      n = Math.max(1, Math.min(n, 300));
      boolean q = Build.VERSION.SDK_INT >= 29;
      String place = q ? MediaStore.Images.Media.RELATIVE_PATH : MediaStore.Images.Media.DATA;
      String where = "(" + place + " LIKE ? OR " + MediaStore.Images.Media.DISPLAY_NAME + " LIKE ?)";
      String[] like = {"%screenshot%", "screenshot%"}, cols = {MediaStore.Images.Media._ID, MediaStore.Images.Media.DATE_ADDED};
      String order = MediaStore.Images.Media.DATE_ADDED + " DESC, " + MediaStore.Images.Media._ID + " DESC";
      Uri all = MediaStore.Images.Media.EXTERNAL_CONTENT_URI;
      Cursor c = null;
      try {
        if (Build.VERSION.SDK_INT >= 30) {
          Bundle b = new Bundle();
          b.putString(ContentResolver.QUERY_ARG_SQL_SELECTION, where);
          b.putStringArray(ContentResolver.QUERY_ARG_SQL_SELECTION_ARGS, like);
          b.putString(ContentResolver.QUERY_ARG_SQL_SORT_ORDER, order);
          b.putInt(ContentResolver.QUERY_ARG_LIMIT, n);
          c = getContentResolver().query(all, cols, b, null);
        } else c = getContentResolver().query(all, cols, where, like, order + " LIMIT " + n);
        while (c != null && c.moveToNext() && out.length() < n) out.put(new JSONObject().put("id", c.getLong(0)).put("t", c.getLong(1) * 1000));
      } catch (Exception e) {
        // no pictures to show
      } finally {
        if (c != null) c.close();
      }
      return out.toString();
    }

    @JavascriptInterface public String takeShared() { String p = sharedPath; sharedPath = ""; return p; }

    @JavascriptInterface public boolean hasGame() { return game() != null; }

    @JavascriptInterface public void openGame() { ui.post(() -> { Intent i = game(); if (i != null) startActivity(i); }); }
  }

  private Intent game() {
    for (String g : GAMES) { Intent i = getPackageManager().getLaunchIntentForPackage(g); if (i != null) return i; }
    return null;
  }

  // ---- the page's files and pictures ----
  private static WebResourceResponse reply(int code, String type, InputStream in) {
    boolean text = type.startsWith("text/") || type.endsWith("json") || type.endsWith("javascript");
    return new WebResourceResponse(type, text ? "utf-8" : null, code, code == 200 ? "OK" : "Not found", Collections.singletonMap("Cache-Control", "no-store"), in);
  }

  private WebResourceResponse answer(Uri u) {
    try {
      String p = u.getPath();
      if (HOST.equals(u.getHost()) && p != null && p.length() > 1) {
        p = p.substring(1);
        if (p.startsWith("shot/")) return reply(200, "image/*", getContentResolver().openInputStream(shot(p.substring(5))));
        if (p.startsWith("thumb/")) return reply(200, "image/jpeg", thumb(shot(p.substring(6))));
        if (p.startsWith("shared/") && shared != null) return reply(200, "image/*", getContentResolver().openInputStream(shared));
        String type = p.endsWith(".html") ? "text/html" : p.endsWith(".js") ? "text/javascript" : p.endsWith(".json") ? "application/json" : p.endsWith(".png") ? "image/png" : null;
        if (type != null && !p.contains("..")) return reply(200, type, getAssets().open("www/" + p));
      }
    } catch (Exception e) {
      // falls through to "not found"
    }
    return reply(404, "text/plain", new ByteArrayInputStream(new byte[0]));
  }

  private static Uri shot(String id) { return ContentUris.withAppendedId(MediaStore.Images.Media.EXTERNAL_CONTENT_URI, Long.parseLong(id)); }

  private InputStream thumb(Uri u) throws Exception {
    if (Build.VERSION.SDK_INT < 29) return getContentResolver().openInputStream(u);
    Bitmap b = getContentResolver().loadThumbnail(u, new Size(320, 640), null);
    ByteArrayOutputStream o = new ByteArrayOutputStream();
    b.compress(Bitmap.CompressFormat.JPEG, 80, o);
    b.recycle();
    return new ByteArrayInputStream(o.toByteArray());
  }
}
