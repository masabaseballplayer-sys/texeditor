/* minimal replacement for libpaper (own code) */
#ifndef PAPER_H
#define PAPER_H
struct paper { const char *name; double w, h; };
int paperinit(void); int paperdone(void);
const struct paper *paperinfo(const char *);
const char *papername(const struct paper *);
double paperpswidth(const struct paper *); double paperpsheight(const struct paper *);
const struct paper *paperfirst(void); const struct paper *papernext(const struct paper *);
const char *systempapername(void); const char *defaultpapername(void);
#endif
