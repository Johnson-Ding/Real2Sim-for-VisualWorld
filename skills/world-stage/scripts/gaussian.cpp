// CPU reference rasterizer, 3D covariance transformed by pinhole Jacobian.
// Per-splat gradient for fixed-geometry degree-zero color optimization.
#include <algorithm>
#include <cmath>
#include <vector>
#include <cstdint>
using namespace std;
struct Item{float z,x,y,a,b,c,opacity;int radius,id;};
float dot(const float*a,const float*b){return a[0]*b[0]+a[1]*b[1]+a[2]*b[2];}
float ease(float v){v=clamp(v,0.f,1.f);return v*v*(3-2*v);}
float hashf(unsigned i){i^=i>>16;i*=0x7feb352d;i^=i>>15;i*=0x846ca68b;i^=i>>16;return (i&0xffffff)/16777216.f;}
extern "C" void draw(int N,float *g,int W,int H,float *cam,float F,float u,float *out,float *err,float *grad){
 vector<Item> layer; layer.reserve(N);
 for(int i=0;i<N;i++){
  float *v=g+16*i,p[]={v[0]-cam[9],v[1]-cam[10],v[2]-cam[11]};
  float alpha=v[15],scale=1;
  if(u<1){
   float h=hashf(i),b=hashf(i+N),t=ease((u-.30f*h-.13f*abs(v[0])/10)/.61f),k=1-t;
   bool spark=h>.988f;
   alpha*=spark?1.f:ease((t-.16f)*1.2f);
   if(alpha<.04f)continue;
   scale=spark?1.f+k*(.4f+1.4f*hashf(i+N*3)):.34f+.66f*t;
   float a=b*6.283185f+u*3.14f,r=3.5f+2.2f*sin(4*a+u*4)+3*hashf(i+2*N);
   float x=r*cos(a),y=r*sin(a),z=.87f+1.8f*cos(a*3+u*3)+(hashf(i+N*3)-.5f)*2.9f;
   p[0]+=k*(x-.78f*v[0]);p[1]+=k*(y+1-.86f*v[1]);p[2]+=k*(z-.75f*v[2]);
  }
  float z=dot(cam+6,p);if(z<.38f)continue;
  float x=dot(cam,p)/z,y=dot(cam+3,p)/z,px=x*F+W*.5f-.5f,py=y*F+H*.5f-.5f;
  if(px<-16||px>=W+16||py<-16||py>=H+16)continue;
  float a=.075f,b=0,c=.075f;
  for(int j=3;j<=9;j+=3){
   float *ax=v+j,t=dot(ax,cam+6),dx=(dot(ax,cam)-x*t)*scale*F/z,dy=(dot(ax,cam+3)-y*t)*scale*F/z;
   a+=dx*dx;b+=dx*dy;c+=dy*dy;
  }
  float det=a*c-b*b;
  layer.push_back({z,px,py,c/det,-2*b/det,a/det,alpha,min(20,int(3*sqrt(max(a,c))+.99f)),i});
 }
 sort(layer.begin(),layer.end(),[](const Item&a,const Item&b){return a.z<b.z;});
 for(auto &p:layer){
  int x0=max(0,int(ceil(p.x-p.radius))),x1=min(W-1,int(p.x+p.radius));
  int y0=max(0,int(ceil(p.y-p.radius))),y1=min(H-1,int(p.y+p.radius));
  float *rgb=g+16*p.id+12;
  for(int y=y0;y<=y1;y++)for(int x=x0;x<=x1;x++){
   int idx=4*(y*W+x);auto o=out+idx;
   if(o[3]>.9995f)continue;
   float dx=x-p.x,dy=y-p.y,r=p.a*dx*dx+p.b*dx*dy+p.c*dy*dy;
   if(r>10)continue;
   float w=(1-o[3])*min(.997f,p.opacity*expf(-.5f*r));
   for(int j=0;j<3;j++)o[j]+=w*rgb[j];o[3]+=w;
   if(err){
    auto q=grad+p.id*4;for(int j=0;j<3;j++)q[j]+=w*err[idx+j];q[3]+=w;
   }
  }
 }
}
