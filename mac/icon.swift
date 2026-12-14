import Cocoa
func color(_ n:Int) -> NSColor {
    return NSColor(srgbRed:CGFloat(n>>16)/255,green:CGFloat(n>>8&255)/255,blue:CGFloat(n&255)/255,alpha:1)
}
func disc(_ x:CGFloat,_ y:CGFloat,_ r:CGFloat,_ c:Int) {
    color(c).setFill()
    NSBezierPath(ovalIn:NSRect(x:x-r,y:y-r,width:2*r,height:2*r)).fill()
}
func polygon(_ coords:[CGFloat],_ c:Int) {
    let p=NSBezierPath()
    p.move(to:NSPoint(x:coords[0],y:coords[1]))
    for i in stride(from:2,to:coords.count,by:2) {p.line(to:NSPoint(x:coords[i],y:coords[i+1]))}
    p.close()
    color(c).setFill();p.fill()
}
func draw(_ size:Int,_ file:String){
    let rep=NSBitmapImageRep(bitmapDataPlanes:nil,pixelsWide:size,pixelsHigh:size,bitsPerSample:8,samplesPerPixel:4,hasAlpha:true,isPlanar:false,colorSpaceName:.deviceRGB,bytesPerRow:0,bitsPerPixel:0)!
    NSGraphicsContext.saveGraphicsState()
    let ctx=NSGraphicsContext(bitmapImageRep:rep)!
    NSGraphicsContext.current=ctx
    ctx.cgContext.scaleBy(x:CGFloat(size)/512,y:CGFloat(size)/512)
    let frame=NSBezierPath(roundedRect:NSRect(x:37,y:37,width:438,height:438),xRadius:97,yRadius:97)
    frame.addClip()
    NSGradient(starting:color(0x94e1de),ending:color(0x125374))!.draw(in:frame,angle:90)
    let gold=0xffc257, white=0xfff3cb,brown=0x6c4132
    disc(376,357,50,gold)
    for i in [55,95,142,176,391,427,467] {disc(CGFloat(i),CGFloat(263+i%64),CGFloat(39+i%30),0xfdf3da)}
    disc(113,-87,299,0x53896e);disc(403,-128,337,0x9aba4b)
    let steel=0x41505c, rust=0xac4e2c
    polygon([137,75,180,137,197,133,165,72],brown)
    polygon([328,74,311,137,334,141,358,73],brown)
    polygon([315,173,421,248,406,207,417,165,394,121],0xa44f40)
    polygon([263,234,353,408,385,395,309,217],brown)
    polygon([296,216,387,364,411,348,331,209],rust)
    polygon([352,412,391,396,385,376,343,392],gold)
    polygon([382,367,418,351,409,332,370,350],gold)
    disc(272,224,115,brown)
    disc(220,191,105,0x90402e)
    disc(190,212,99,0xba6236)
    disc(215,326,90,steel)
    disc(201,338,76,0xa05437)
    disc(250,346,13,gold)
    disc(180,355,16,brown)
    disc(180,355,9,0x273841)
    polygon([125,329,306,318,300,286,121,300],gold)
    disc(290,254,78,0x73352c)
    disc(284,268,67,rust)
    polygon([216,260,355,260,358,236,210,237],gold)
    for x:CGFloat in [261,308] {disc(x,293,17,gold);disc(x,293,12,steel)}
    polygon([226,181,227,226,319,226,323,183],white)
    polygon([213,217,238,242,311,242,334,214],0xe55c32)
    for x:CGFloat in [243,270,297] {polygon([x-6,189,x-6,207,x+6,207,x+6,189],brown)}
    disc(131,221,30,gold);disc(124,222,21,steel)
    polygon([88,183,202,171,201,141,116,139],0x3d272b)
    polygon([109,182,122,180,119,167],gold)
    polygon([142,179,153,178,150,164],gold)
    polygon([178,176,193,175,188,161],gold)
    polygon([103,146,206,140,198,116,131,120],0xcd793d)
    disc(309,147,20,gold);disc(309,147,11,brown)
    NSGraphicsContext.restoreGraphicsState()
    try! rep.representation(using:.png,properties:[:])!.write(to:URL(fileURLWithPath:"output/Castle.iconset/"+file+".png"))
}
for size in [16,32,128,256,512] {
    draw(size,"icon_\(size)x\(size)")
    draw(2*size,"icon_\(size)x\(size)@2x")
}
