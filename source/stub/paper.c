#include <paper.h>
#include <strings.h>
static const struct paper t[]={{"a4",595.276,841.89},{"a5",419.528,595.276},{"a3",841.89,1190.55},{"b5",498.898,708.661},{"b4",708.661,1000.63},{"jisb5",515.906,728.504},{"jisb4",728.504,1031.81},{"letter",612,792},{"legal",612,1008},{0,0,0}};
int paperinit(void){return 0;} int paperdone(void){return 0;}
const struct paper *paperinfo(const char*n){for(const struct paper*p=t;p->name;p++)if(!strcasecmp(n,p->name))return p;return 0;}
const char *papername(const struct paper*p){return p->name;}
double paperpswidth(const struct paper*p){return p->w;} double paperpsheight(const struct paper*p){return p->h;}
const struct paper *paperfirst(void){return t;} const struct paper *papernext(const struct paper*p){return (p+1)->name?p+1:0;}
const char *systempapername(void){return "a4";} const char *defaultpapername(void){return "a4";}
