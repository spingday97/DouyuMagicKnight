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
import android.text.TextUtils;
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
import android.widget.EditText;
import android.widget.FrameLayout;
import android.widget.LinearLayout;
import android.widget.PopupMenu;
import android.widget.TextView;
import android.widget.Toast;

import java.io.BufferedReader;
import java.io.InputStream;
import java.io.InputStreamReader;
import java.nio.charset.StandardCharsets;

public class MainActivity extends Activity {

    private static final String PREFS_NAME = "douyu_magic_knight_prefs";
    private static final String KEY_RID = "rid";
    private static final String KEY_KEEP_SCREEN_ON = "keep_screen_on";
    private static final String DEFAULT_RID = "11921577";
    private static final String BASE_DOMAIN = "https://" + "www." + "douyu.com/";

    private WebView webView;
    private FrameLayout webContainer;
    private TextView btnRoom;
    private TextView btnKeepScreen;
    private SharedPreferences prefs;
    private String currentRid;
    private boolean keepScreenOn;
    private String cachedJs;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);

        requestWindowFeature(Window.FEATURE_NO_TITLE);

        prefs = getSharedPreferences(PREFS_NAME, MODE_PRIVATE);
        currentRid = prefs.getString(KEY_RID, DEFAULT_RID);
        keepScreenOn = prefs.getBoolean(KEY_KEEP_SCREEN_ON, true);
        applyKeepScreenOn();

        LinearLayout root = new LinearLayout(this);
        root.setOrientation(LinearLayout.VERTICAL);
        root.setBackgroundColor(Color.parseColor("#14171F"));
        root.setFitsSystemWindows(true);

        LinearLayout topBar = buildTopBar();
        root.addView(topBar, new LinearLayout.LayoutParams(
                LinearLayout.LayoutParams.MATCH_PARENT,
                LinearLayout.LayoutParams.WRAP_CONTENT
        ));

        webContainer = new FrameLayout(this);
        webContainer.setBackgroundColor(Color.parseColor("#0F1117"));
        root.addView(webContainer, new LinearLayout.LayoutParams(
                LinearLayout.LayoutParams.MATCH_PARENT,
                0,
                1f
        ));

        if (WebViewHolder.webView == null) {
            webView = new WebView(getApplicationContext());
            WebViewHolder.webView = webView;
            initWebView(webView);
            webView.loadUrl(getGameUrl());
        } else {
            webView = WebViewHolder.webView;
        }
        attachWebViewToContainer();

        setContentView(root);
    }

    private LinearLayout buildTopBar() {
        LinearLayout bar = new LinearLayout(this);
        bar.setOrientation(LinearLayout.HORIZONTAL);
        bar.setGravity(Gravity.CENTER_VERTICAL);
        bar.setBackgroundColor(Color.parseColor("#161922"));
        bar.setPadding(dp(10), dp(8), dp(10), dp(8));

        btnRoom = makePill("房间 " + currentRid, "#242938", "#353C50");
        btnRoom.setOnClickListener(v -> showChangeRidDialog());
        bar.addView(btnRoom);

        TextView btnGame = makePill("游戏", "#FF6A3D", "#FF6A3D");
        btnGame.setOnClickListener(v -> webView.loadUrl(getGameUrl()));
        bar.addView(btnGame, pillLp());

        TextView btnFloat = makePill("悬浮", "#2563EB", "#2563EB");
        btnFloat.setOnClickListener(v -> enterFloatingMode());
        bar.addView(btnFloat, pillLp());

        btnKeepScreen = makePill("", "#242938", "#353C50");
        updateKeepScreenBtn();
        btnKeepScreen.setOnClickListener(v -> {
            keepScreenOn = !keepScreenOn;
            prefs.edit().putBoolean(KEY_KEEP_SCREEN_ON, keepScreenOn).apply();
            applyKeepScreenOn();
            updateKeepScreenBtn();
            Toast.makeText(this, keepScreenOn ? "已开启屏幕常亮" : "已关闭屏幕常亮", Toast.LENGTH_SHORT).show();
        });
        bar.addView(btnKeepScreen, pillLp());

        View spacer = new View(this);
        bar.addView(spacer, new LinearLayout.LayoutParams(0, 1, 1f));

        TextView btnMore = makePill("⋯", "#242938", "#353C50");
        btnMore.setOnClickListener(this::showMoreMenu);
        bar.addView(btnMore);

        return bar;
    }

    private LinearLayout.LayoutParams pillLp() {
        LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(
                LinearLayout.LayoutParams.WRAP_CONTENT,
                LinearLayout.LayoutParams.WRAP_CONTENT
        );
        lp.setMarginStart(dp(6));
        return lp;
    }

    private TextView makePill(String text, String bgHex, String strokeHex) {
        TextView tv = new TextView(this);
        tv.setText(text);
        tv.setTextColor(Color.WHITE);
        tv.setTextSize(12);
        tv.setSingleLine(true);
        tv.setEllipsize(TextUtils.TruncateAt.END);
        tv.setPadding(dp(10), dp(6), dp(10), dp(6));
        setPillStyle(tv, bgHex, strokeHex);
        return tv;
    }

    private void setPillStyle(TextView tv, String bgHex, String strokeHex) {
        GradientDrawable d = new GradientDrawable();
        d.setColor(Color.parseColor(bgHex));
        d.setCornerRadius(dp(18));
        d.setStroke(dp(1), Color.parseColor(strokeHex));
        tv.setBackground(d);
    }

    private void updateKeepScreenBtn() {
        if (btnKeepScreen == null) return;
        if (keepScreenOn) {
            btnKeepScreen.setText("● 常亮");
            setPillStyle(btnKeepScreen, "#1F3B2E", "#2D6A4F");
        } else {
            btnKeepScreen.setText("○ 常亮");
            setPillStyle(btnKeepScreen, "#242938", "#353C50");
        }
    }

    private void showMoreMenu(View anchor) {
        PopupMenu popup = new PopupMenu(this, anchor);
        popup.getMenu().add(0, 1, 0, "去直播间页面");
        popup.getMenu().add(0, 2, 1, "登录斗鱼账号");
        popup.getMenu().add(0, 3, 2, "刷新页面");
        popup.getMenu().add(0, 4, 3, "清理缓存");
        popup.getMenu().add(0, 5, 4, "检查脚本状态 / 强制重注");
        popup.setOnMenuItemClickListener(item -> {
            switch (item.getItemId()) {
                case 1:
                    webView.loadUrl(getRoomUrl());
                    return true;
                case 2:
                    webView.loadUrl(BASE_DOMAIN + "member/login");
                    return true;
                case 3:
                    webView.reload();
                    return true;
                case 4:
                    webView.clearCache(true);
                    webView.clearHistory();
                    Toast.makeText(this, "缓存已清理", Toast.LENGTH_SHORT).show();
                    return true;
                case 5:
                    checkAndReinjectScript();
                    return true;
            }
            return false;
        });
        popup.show();
    }

    private void checkAndReinjectScript() {
        webView.evaluateJavascript(
                "(function(){var p=!!document.getElementById('d3-panel');var e=window.__mkBootErr||'';return (p?'1':'0')+'|'+e;})()",
                val -> {
                    String raw = (val != null && val.length() >= 2 && val.startsWith("\"") && val.endsWith("\""))
                            ? val.substring(1, val.length() - 1) : String.valueOf(val);
                    boolean hasPanel = raw.startsWith("1|");
                    String err = raw.contains("|") ? raw.substring(raw.indexOf('|') + 1) : "";
                    if (!hasPanel) {
                        if (cachedJs == null) injectMagicKnightJs(webView);
                        else webView.evaluateJavascript(cachedJs, null);
                    }
                    new AlertDialog.Builder(this)
                            .setTitle("脚本状态")
                            .setMessage("面板存在: " + hasPanel
                                    + (err.isEmpty() ? "" : "\n错误: " + err)
                                    + (!hasPanel ? "\n已尝试重注 cachedJs" : ""))
                            .setPositiveButton("确定", null)
                            .show();
                }
        );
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
                view.postDelayed(() -> view.evaluateJavascript(
                        "(function(){return document.getElementById('d3-panel')?'1':'0';})()",
                        v -> {
                            if (!"\"1\"".equals(v) && cachedJs != null && !cachedJs.isEmpty()) {
                                view.evaluateJavascript(cachedJs, null);
                            }
                        }), 1500);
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
                        if (btnRoom != null) btnRoom.setText("房间 " + currentRid);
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

    private void enterFloatingMode() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M && !Settings.canDrawOverlays(this)) {
            Intent intent = new Intent(Settings.ACTION_MANAGE_OVERLAY_PERMISSION,
                    Uri.parse("package:" + getPackageName()));
            startActivity(intent);
            Toast.makeText(this, "请先授予悬浮窗权限", Toast.LENGTH_SHORT).show();
            return;
        }
        WebViewHolder.detachFromParent();
        Intent serviceIntent = new Intent(this, FloatingKeepAliveService.class);
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            startForegroundService(serviceIntent);
        } else {
            startService(serviceIntent);
        }
        moveTaskToBack(true);
    }

    private int dp(int v) {
        return Math.round(v * getResources().getDisplayMetrics().density);
    }

    private void attachWebViewToContainer() {
        if (webContainer != null && WebViewHolder.webView != null && WebViewHolder.webView.getParent() != webContainer) {
            WebViewHolder.detachFromParent();
            webContainer.addView(WebViewHolder.webView, 0, new FrameLayout.LayoutParams(
                    FrameLayout.LayoutParams.MATCH_PARENT,
                    FrameLayout.LayoutParams.MATCH_PARENT
            ));
        }
    }

    @Override
    protected void onResume() {
        super.onResume();
        if (WebViewHolder.isFloating) {
            stopService(new Intent(this, FloatingKeepAliveService.class));
            WebViewHolder.isFloating = false;
        }
        attachWebViewToContainer();
        if (webView != null) {
            webView.onResume();
        }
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
        if (!WebViewHolder.isFloating && webView != null) {
            webView.destroy();
            WebViewHolder.webView = null;
        }
        super.onDestroy();
    }
}
