var hoverZoomPlugins = hoverZoomPlugins || [];
hoverZoomPlugins.push({
    name:'dokuwiki_a',
    version:'0.1',
    prepareImgLinks:function (callback) {
        var res = [];

        // DokuWiki is self-hosted on many domains, so match its media URLs
        // instead of a hostname. Thumbnails are the original media served
        // through fetch.php (or the rewritten /_media/ path) with w/h size
        // parameters; dropping w/h returns the full-size image.
        // sample: https://www.dokuwiki.org/lib/exe/fetch.php?w=200&h=150&media=wiki:dokuwiki-128.png
        //      -> https://www.dokuwiki.org/lib/exe/fetch.php?media=wiki:dokuwiki-128.png
        // sample: https://example.org/wiki/_media/ns/photo.jpg?w=200&cache=cache
        //      -> https://example.org/wiki/_media/ns/photo.jpg?cache=cache

        function fullsizeUrl(src) {
            var hashIndex = src.indexOf('#');
            var hash = '';
            if (hashIndex !== -1) {
                hash = src.substring(hashIndex);
                src = src.substring(0, hashIndex);
            }

            var queryIndex = src.indexOf('?');
            if (queryIndex === -1) return;
            var path = src.substring(0, queryIndex);
            var params = src.substring(queryIndex + 1).split('&');

            var isFetch = /\/lib\/exe\/fetch\.php$/.test(path);
            var isMedia = path.indexOf('/_media/') !== -1;
            if (!isFetch && !isMedia) return;

            var resized = false;
            var media = '';
            var kept = [];
            for (var i = 0; i < params.length; i++) {
                var eq = params[i].indexOf('=');
                var key = eq === -1 ? params[i] : params[i].substring(0, eq);
                var value = eq === -1 ? '' : params[i].substring(eq + 1);
                if ((key === 'w' || key === 'h') && /^\d*$/.test(value)) {
                    if (value !== '' && value !== '0') resized = true;
                } else {
                    if (key === 'media') media = value;
                    kept.push(params[i]);
                }
            }
            if (!resized) return;

            if (isFetch) {
                // require a local media id with an image extension; external
                // media (media=http...) is token-signed for the resized size,
                // so a stripped URL would not be valid
                if (!media || /^https?(%3a|:)/i.test(media)) return;
                if (!/\.(jpe?g|png|gif|webp|svg|bmp|avif)$/i.test(media)) return;
            } else if (!/\.(jpe?g|png|gif|webp|svg|bmp|avif)$/i.test(path)) {
                return;
            }

            return path + (kept.length ? '?' + kept.join('&') : '') + hash;
        }

        $('img[src*="/lib/exe/fetch.php?"], img[src*="/_media/"]').each(function() {
            var url = fullsizeUrl(this.src);
            if (!url || url === this.src) return;

            var link = $(this);
            if (link.data().hoverZoomSrc == undefined) { link.data().hoverZoomSrc = [] }
            if (link.data().hoverZoomSrc.indexOf(url) == -1) {
                link.data().hoverZoomSrc.unshift(url);
                res.push(link);
            }
        });

        if (res.length) {
            callback($(res), this.name);
        }
    }
});
