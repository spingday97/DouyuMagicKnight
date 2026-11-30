package com.spingday97.douyumagicknight;

import android.app.Activity;
import android.app.AlertDialog;
import android.content.Intent;
import android.content.SharedPreferences;
import android.graphics.Color;
import android.graphics.drawable.GradientDrawable;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.provider.Settings;
import android.text.InputType;
import android.view.Gravity;
import android.view.View;
import android.view.Window;
import android.view.WindowManager;
import android.webkit.CookieManager;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Button;
import android.widget.EditText;
import android.widget.FrameLayout;
import android.widget.Toast;

import java.io.BufferedReader;
import java.io.InputStream;
import java.io.InputStreamReader;
import java.nio.charset.StandardCharsets;

public class MainActivity extends Activity {

    private static final String PREFS_NAME = "douyu_magic_knight_prefs";
    private static final String KEY_RID = "rid";
    private static final String KEY_KEEP_SCREEN_ON = "keep_screen_on";
    private static final String KEY_FLOATING = "floating_enabled";
    private static final String DEFAULT_RID = "11921577";
    private static final String BASE_DOMAIN = "https://www.douyu.com/";

    private WebView webView;
    private FrameLayout root;
    private SharedPreferences prefs;
    private String currentRid;
    private boolean keepScreenOn;
    private boolean floatingEnabled;
    private String cachedJs;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);

        requestWindowFeature(Window.FEATURE_NO_TITLE);
        getWindow().setFlags(
                WindowManager.LayoutParams.FLAG_FULLSCREEN,
                WindowManager.LayoutParams.FLAG_FULLSCREEN
        );

        prefs = getSharedPreferences(PREFS_NAME, MODE_PRIVATE);
        currentRid = prefs.getString(KEY_RID, DEFAULT_RID);
        keepScreenOn = prefs.getBoolean(KEY_KEEP_SCREEN_ON, true);
        floatingEnabled = prefs.getBoolean(KEY_FLOATING, false);
        applyKeepScreenOn();

        root = new FrameLayout(this);
        root.setLayoutParams(new FrameLayout.LayoutParams(
                FrameLayout.LayoutParams.MATCH_PARENT,
                FrameLayout.LayoutParams.MATCH_PARENT
        ));

        webView = new WebView(this);
        WebViewHolder.webView = webView;
        webView.setLayoutParams(new FrameLayout.LayoutParams(
                FrameLayout.LayoutParams.MATCH_PARENT,
                FrameLayout.LayoutParams.MATCH_PARENT
        ));
        initWebView(webView);
        root.addView(webView);

        Button menuBtn = createMenuButton();
        root.addView(menuBtn);

        setContentView(root);
        webView.loadUrl(getGameUrl());
    }

    private void initWebView(WebView wv) {
        WebSettings ws = wv.getSettings();
        ws.setJavaScriptEnabled(true);
        ws.setDomStorageEnabled(true);
        ws.setDatabaseEnabled(true);
        ws.setUseWideViewPort(true);
        ws.setLoadWithOverviewMode(true);
        ws.setMediaPlaybackRequiresUserGesture(false);
        ws.setMixedContentMode(WebSettings.MIXED_CONTENT_ALWAYS_ALLOW);

        String ua = ws.getUserAgentString();
        if (ua != null) {
            ws.setUserAgentString(ua.replace("; wv)", ")"));
        }

        CookieManager cm = CookieManager.getInstance();
        cm.setAcceptCookie(true);
        cm.setAcceptThirdPartyCookies(wv, true);

        wv.setWebChromeClient(new WebChromeClient());
        wv.setWebViewClient(new WebViewClient() {
            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                String url = request.getUrl().toString();
                return !(url.startsWith("http://") || url.startsWith("https://"));
            }

            @Override
            public void onPageFinished(WebView view, String url) {
                super.onPageFinished(view, url);
                CookieManager.getInstance().flush();
                injectMagicKnightJs(view);
            view.postDelayed(() -> view.evaluateJavascript("(function(){return document.getElementById('d3-panel')?'1':'0';})()", v -> { if (!"\"1\"".equals(v) && cachedJs != null && !cachedJs.isEmpty()) view.evaluateJavascript(cachedJs, null); }), 1500);
            }
        });
    }

    private void injectMagicKnightJs(WebView view) {
      if (cachedJs == null) {
            String p1 = loadAsset("mk_part1.js");
            String p2 = loadAsset("mk_part2.js");
            cachedJs = (!p1.isEmpty() && !p2.isEmpty()) ? (p1 + "\n" + p2) : loadAsset("magic_knight.js");
        }
        if (!cachedJs.isEmpty()) {
            view.evaluateJavascript(cachedJs, null);
        }
    }

    private String loadAsset(String name) {
        try {
            InputStream is = getAssets().open(name);
            BufferedReader reader = new BufferedReader(new InputStreamReader(is, StandardCharsets.UTF_8));
            StringBuilder sb = new StringBuilder();
            String line;
            while ((line = reader.readLine()) != null) {
                sb.append(line).append('\n');
            }
            reader.close();
            return sb.toString();
        } catch (Exception e) {
            return "";
        }
    }

    private Button createMenuButton() {
        Button btn = new Button(this);
        btn.setText("菜单");
        btn.setTextSize(12);
        btn.setTextColor(Color.WHITE);
        btn.setAllCaps(false);
        btn.setPadding(24, 12, 24, 12);

        GradientDrawable bg = new GradientDrawable();
        bg.setColor(0x88000000);
        bg.setCornerRadius(24);
        btn.setBackground(bg);

        FrameLayout.LayoutParams lp = new FrameLayout.LayoutParams(
                FrameLayout.LayoutParams.WRAP_CONTENT,
                FrameLayout.LayoutParams.WRAP_CONTENT
        );
       lp.gravity = Gravity.TOP | Gravity.CENTER_HORIZONTAL;
        lp.setMargins(0, dp(6), 0, 0);
        btn.setLayoutParams(lp);

        btn.setOnClickListener(new View.OnClickListener() {
            @Override
            public void onClick(View v) {
                showMenuDialog();
            }
        });
        return btn;
    }

    private void showMenuDialog() {
        String screenLabel = keepScreenOn ? "关闭屏幕常亮（当前：开启）" : "开启屏幕常亮（当前：关闭）";
        String floatLabel = floatingEnabled ? "关闭系统悬浮窗" : "开启系统悬浮窗";
        String[] items = new String[]{
                "切换房间号 (当前: " + currentRid + ")",
                "去直播间页面",
                "回到游戏页",
                "登录斗鱼账号",
                floatLabel,
                screenLabel,
                "刷新页面",
                "清理缓存", "检查脚本状态 / 强制重注"
        };

        new AlertDialog.Builder(this)
                .setTitle("魔法骑士菜单")
                .setItems(items, (dialog, which) -> {
                    switch (which) {
                        case 0:
                            showChangeRidDialog();
                            break;
                        case 1:
                            webView.loadUrl(getRoomUrl());
                            break;
                        case 2:
                            webView.loadUrl(getGameUrl());
                            break;
                        case 3:
                            webView.loadUrl(BASE_DOMAIN + "member/login");
                            break;
                        case 4:
                            toggleFloatingWindow();
                            break;
                        case 5:
                            keepScreenOn = !keepScreenOn;
                            prefs.edit().putBoolean(KEY_KEEP_SCREEN_ON, keepScreenOn).apply();
                            applyKeepScreenOn();
                            Toast.makeText(this, keepScreenOn ? "已开启屏幕常亮" : "已关闭屏幕常亮", Toast.LENGTH_SHORT).show();
                            break;
                        case 6:
                            webView.reload();
                            break;
                        case 7:
                            webView.clearCache(true);
                            webView.clearHistory();
                            Toast.makeText(this, "缓存已清理", Toast.LENGTH_SHORT).show();
                            break;
                        case 8: webView.evaluateJavascript("(function(){var p=!!document.getElementById('d3-panel');var e=window.__mkBootErr||'';return (p?'1':'0')+'|'+e;})()", val -> { String raw = (val != null && val.length() >= 2 && val.startsWith("\"") && val.endsWith("\"")) ? val.substring(1, val.length() - 1) : String.valueOf(val); boolean hasPanel = raw.startsWith("1|"); String err = raw.contains("|") ? raw.substring(raw.indexOf('|') + 1) : ""; if (!hasPanel) { if (cachedJs == null) injectMagicKnightJs(webView); else webView.evaluateJavascript(cachedJs, null); } new AlertDialog.Builder(this).setTitle("脚本状态").setMessage("面板存在: " + hasPanel + (err.isEmpty() ? "" : "\n错误: " + err) + (!hasPanel ? "\n已尝试重注 cachedJs" : "")).setPositiveButton("确定", null).show(); }); break; }
                })
                .setNegativeButton("取消", null)
                .show();
    }

    private void showChangeRidDialog() {
        final EditText input = new EditText(this);
        input.setInputType(InputType.TYPE_CLASS_NUMBER);
        input.setText(currentRid);
        input.setSelection(currentRid.length());

        new AlertDialog.Builder(this)
                .setTitle("切换房间号")
                .setView(input)
                .setPositiveButton("确定", (dialog, which) -> {
                    String newRid = input.getText().toString().trim();
                    if (!newRid.isEmpty()) {
                        currentRid = newRid;
                        prefs.edit().putString(KEY_RID, currentRid).apply();
                        webView.loadUrl(getGameUrl());
                    }
                })
                .setNegativeButton("取消", null)
                .show();
    }

    private void applyKeepScreenOn() {
        if (keepScreenOn) {
            getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        } else {
            getWindow().clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        }
    }

    private String getGameUrl() {
        return BASE_DOMAIN + "pages/vibe-lab-act202608-game/home?rid=" + currentRid + "&isAnchorSide=0";
    }

    private String getRoomUrl() {
        return BASE_DOMAIN + currentRid;
    }

    private void toggleFloatingWindow() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M && !Settings.canDrawOverlays(this)) {
            Intent intent = new Intent(Settings.ACTION_MANAGE_OVERLAY_PERMISSION,
                    Uri.parse("package:" + getPackageName()));
            startActivity(intent);
            Toast.makeText(this, "请先授予悬浮窗权限", Toast.LENGTH_SHORT).show();
            return;
        }
        Intent serviceIntent = new Intent(this, FloatingKeepAliveService.class);
        if (floatingEnabled) {
            stopService(serviceIntent);
            floatingEnabled = false;
            attachWebViewToRoot();
            Toast.makeText(this, "已关闭系统悬浮窗", Toast.LENGTH_SHORT).show();
        } else {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                startForegroundService(serviceIntent);
            } else {
                startService(serviceIntent);
            }
            floatingEnabled = true;
            Toast.makeText(this, "已开启系统悬浮窗", Toast.LENGTH_SHORT).show();
        }
        prefs.edit().putBoolean(KEY_FLOATING, floatingEnabled).apply();
    }

    private int dp(int v) {
        return Math.round(v * getResources().getDisplayMetrics().density);
    }


    private void attachWebViewToRoot() {
        if (!WebViewHolder.isFloating && WebViewHolder.webView != null && WebViewHolder.webView.getParent() != root) {
            WebViewHolder.detachFromParent();
            root.addView(WebViewHolder.webView, 0, new FrameLayout.LayoutParams(
                    FrameLayout.LayoutParams.MATCH_PARENT,
                    FrameLayout.LayoutParams.MATCH_PARENT
            ));
        }
    }

    @Override
    protected void onResume() {
        super.onResume();
        attachWebViewToRoot();
    }
    @Override
    public void onBackPressed() {
        if (webView != null && webView.canGoBack()) {
            webView.goBack();
        } else {
            super.onBackPressed();
        }
    }

    @Override
    protected void onDestroy() {
        if (webView != null) {
            webView.destroy();
        }
        super.onDestroy();
    }
}
