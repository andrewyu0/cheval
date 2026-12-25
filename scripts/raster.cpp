#include <cmath>
#include <cstdio>
#include <vector>
#include <algorithm>
using namespace std;
struct V{float x,y,z; V operator+(V o)const{return{x+o.x,y+o.y,z+o.z};} V operator-(V o)const{return{x-o.x,y-o.y,z-o.z};} V operator*(float s)const{return{x*s,y*s,z*s};}};
float dot(V a,V b){return a.x*b.x+a.y*b.y+a.z*b.z;} V cross(V a,V b){return {a.y*b.z-a.z*b.y,a.z*b.x-a.x*b.z,a.x*b.y-a.y*b.x};}
V norm(V a){return a*(1.f/std::max(.0001f,sqrtf(dot(a,a))));} float clamp(float x){return std::min(1.f,std::max(0.f,x));} float smooth(float a,float b,float x){float t=clamp((x-a)/(b-a));return t*t*(3-2*t);}
struct Pt{V p,n;float tone;};
int main(){
 FILE*f=fopen("mesh.bin","rb");fseek(f,0,SEEK_END);size_t n=ftell(f)/sizeof(Pt);rewind(f);vector<Pt> P(n);fread(P.data(),sizeof(Pt),n,f);fclose(f);
 int W=700,H=700;vector<float> D(W*H);vector<unsigned char> pix(W*H*3);
 float yaw[6]={-.59,3.1415926-.32,1.01,1.84,.55,2.05},pitch[6]={.10,.19,.18,.10,.07,-.12};
 for(int j=0;j<6;j++){
  fill(D.begin(),D.end(),-999.f);for(int i=0;i<W*H;i++){pix[i*3]=244;pix[i*3+1]=242;pix[i*3+2]=236;}
  V eye={sinf(yaw[j])*cosf(pitch[j]),sinf(pitch[j]),cosf(yaw[j])*cosf(pitch[j])},R={cosf(yaw[j]),0,-sinf(yaw[j])},U=norm(cross(eye,R));
  auto view=[&](V p){float z=j==5?2.45f:1.f;float sx=j==5?.02f:0.f;float sy=j==5?-.80f:0.f;return V{W*.5f*(1+dot(p,R)*z+sx),H*.5f*(1-dot(p,U)*z-sy),dot(p,eye)};};
  V k=norm({-.5,.85,.55}),fll=norm({.65,.4,-.75}),sky1=norm({-.65,.9,.42}),sky2=norm({.7,.7,-.45}),sky3=norm({-.1,.76,-.64});
  for(size_t i=0;i<n;i+=3){
   Pt A=P[i],B=P[i+1],C=P[i+2];V a=view(A.p),b=view(B.p),c=view(C.p);
   float det=(b.y-c.y)*(a.x-c.x)+(c.x-b.x)*(a.y-c.y);if(fabs(det)<1e-5)continue;
   bool back=det>0; // raster y flipped, positive det = backside
   int x0=max(0,(int)floor(min({a.x,b.x,c.x}))),x1=min(W-1,(int)ceil(max({a.x,b.x,c.x}))),y0=max(0,(int)floor(min({a.y,b.y,c.y}))),y1=min(H-1,(int)ceil(max({a.y,b.y,c.y})));
   for(int y=y0;y<=y1;y++)for(int x=x0;x<=x1;x++){
    float sx=x+.5f,sy=y+.5f,aa=((b.y-c.y)*(sx-c.x)+(c.x-b.x)*(sy-c.y))/det,bb=((c.y-a.y)*(sx-c.x)+(a.x-c.x)*(sy-c.y))/det,cc=1-aa-bb;if(aa<0||bb<0||cc<0)continue;
    float z=aa*a.z+bb*b.z+cc*c.z;int idx=y*W+x;if(z<=D[idx])continue;D[idx]=z;
    V N=norm(A.n*aa+B.n*bb+C.n*cc);if(back)N=N*(-1);V rr=N*(2*dot(N,eye))-eye;
    float key=max(0.f,dot(N,k)),fill=max(0.f,dot(N,fll)),soft=powf(max(0.f,dot(rr,sky1)),9),strip=powf(max(0.f,dot(rr,sky2)),19),sky=smooth(-.28,.65,rr.y),rim=powf(1-fabs(dot(N,eye)),3),room=powf(max(0.f,dot(rr,sky3)),6);
    float gallery=powf(max(0.f,dot(rr,norm({.22,.24,-.95}))),6);float tone=A.tone;float base[3]={.118f,.112f,.091f};float sk[3]={.13,.116,.092},ss[3]={.87,.85,.79},st[3]={.48,.45,.40},ro[3]={.17,.15,.12};for(int ch=0;ch<3;ch++){float q=(base[ch]+tone)*(.57+key*.58+fill*.35)+sk[ch]*sky+ss[ch]*soft+st[ch]*strip+ro[ch]*room+gallery*.19+rim*.045;if(tone<-.052)q*=.57;pix[idx*3+ch]=(unsigned char)(255*clamp(q));}
   }
  }
  char name[64];sprintf(name,"raster-%d.ppm",j);f=fopen(name,"wb");fprintf(f,"P6\n%d %d\n255\n",W,H);fwrite(pix.data(),1,pix.size(),f);fclose(f);
 }
}
