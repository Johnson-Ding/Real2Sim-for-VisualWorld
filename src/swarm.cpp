#include <algorithm>
#include <cmath>
using namespace std;
float random01(unsigned i){i^=i>>16;i*=0x7feb352d;i^=i>>15;i*=0x846ca68b;i^=i>>16;return (i&0xffffff)/16777216.f;}
float sm(float a,float b,float x){x=clamp((x-a)/(b-a),0.f,1.f);return x*x*(3-2*x);}
extern "C" void drift(int N,const float*src,float*g,float t){
 for(int i=0;i<N;i++,g+=16,src+=16){
  float h=random01(i+1001),b=random01(i+N),q=random01(i+3*N),j=random01(i+4*N);
  float edge=hypot(src[0]/src[2],src[1]/src[2]);
  float end=8.55f+edge*4.8f+1.4f*(b-.5f)+.35f*sin(2*src[0]+src[1]);
  float s=sm(end-4.8f,end,t),k=1-s;
  if(k==0)continue;
  bool spark=h<.065f;
  float a=spark?1:sm(.53f,.97f,s);
  if(a<.002f){g[15]=0;continue;}
  // Helical strands gather around the axis of the observation door.
  float depth=12.8f*q-4.7f;
  float phase=(.56f*depth+.59f*t)+int(3*j)*2.0943951f;
  float w=sin(phase*1.7f+q*5-t*.37f);
  float r=(1.92f+.6f*w+(b-.5f)*(.25f+1.7f*b))*(1-.5f*sm(0,6,t))+.28f;
  float phi=phase+(b-.5f)*1.4f+random01(i+8*N)*(.1f+b*b*.9f);
  float x=r*cos(phi),y=r*sin(phi)*(.64f+.22f*sm(0,5,t));
  float arc=sm(0,1,s);
  g[0]=x*(1-arc)+src[0]*arc;
  g[1]=y*(1-arc)+src[1]*arc;
  g[2]=depth*k+src[2]*s;
  float l=sm(.48f,1.f,s);
  float size=spark?.22f+1.42f*powf(random01(i+6*N),5):.31f;
  for(int c=3;c<12;c++)g[c]*=size+(1-size)*l;
  bool amber=j>.67f;
  float power=(.57f+1.4f*random01(i+5*N))*(.8f+.2f*sin(t*2+phi*2));
  float col[]={amber?1.58f:.31f,amber?.95f:1.f,amber?.47f:1.22f};
  for(int c=0;c<3;c++)g[c+12]=src[c+12]*l+col[c]*power*(1-l);
  g[15]*=(.65f+.35f*l+.35f*(1-s))*a*(spark?.68f+.32f*l:1.f);
 }
}
