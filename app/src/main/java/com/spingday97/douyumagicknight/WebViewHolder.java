package com.spingday97.douyumagicknight;

import android.view.ViewGroup;
import android.view.ViewParent;
import android.webkit.WebView;

public class WebViewHolder {
    public static WebView webView;
    public static boolean isFloating = false;

    public static void detachFromParent() {
        if (webView != null) {
            ViewParent p = webView.getParent();
            if (p instanceof ViewGroup) {
                ((ViewGroup) p).removeView(webView);
            }
        }
    }
}
